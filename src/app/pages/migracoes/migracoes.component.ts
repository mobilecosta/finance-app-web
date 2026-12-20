import { Component, inject, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  PoButtonModule,
  PoFieldModule,
  PoLoadingModule,
  PoNotificationService,
  PoPageModule,
  PoSelectOption,
  PoTableColumn,
  PoTableModule,
  PoWidgetModule,
} from '@po-ui/ng-components';
import { FinanceApiService } from '../../core/finance-api.service';
import {
  ColumnMapping,
  DEFAULT_MAPPING,
  DEFAULT_SPREADSHEET_ID,
  DEFAULT_TABS,
  TabPreview,
  buildMigrationPayload,
  downloadJson,
  fetchTabViaApi,
  fetchTabViaBackend,
  guessMapping,
  normalizeTab,
  parseCsv,
} from '../../core/sheet-migration.util';

const SAMPLE: Record<string, string> = {
  '01-2026': `Data;Descrição;Valor;Tipo;Categoria;Status
05/01/2026;Salário mensal;8500,00;Receita;Salário;completed
10/01/2026;Aluguel apartamento;-2200,00;Despesa;Moradia;completed
15/01/2026;Supermercado;-842,35;Despesa;Alimentação;completed`,
  '02-2026': `Data;Descrição;Valor;Tipo;Categoria;Status
05/02/2026;Salário mensal;8500,00;Receita;Salário;completed
08/02/2026;Conta de luz;-187,90;Despesa;Moradia;completed`,
};

@Component({
  selector: 'app-migracoes',
  standalone: true,
  imports: [
    CurrencyPipe,
    FormsModule,
    PoPageModule,
    PoWidgetModule,
    PoFieldModule,
    PoButtonModule,
    PoTableModule,
    PoLoadingModule,
  ],
  template: `
    <po-page-default
      p-title="Migrações — Financeiro"
      p-subtitle="Prévia dos dados migrados a partir da planilha do Google para a rotina de transações"
    >
      @if (loading()) {
        <po-loading-overlay p-text="Carregando prévia da planilha..."></po-loading-overlay>
      }

      <po-widget p-title="Origem dos dados" class="fp-mb-2">
        <div class="po-row">
          <div class="po-md-5">
            <po-input name="spreadsheetId" p-label="Spreadsheet ID" [(ngModel)]="spreadsheetId"></po-input>
          </div>
          <div class="po-md-4">
            <po-input name="tabsText" p-label="Abas (separadas por vírgula)" [(ngModel)]="tabsText"></po-input>
          </div>
          <div class="po-md-3">
            <po-select name="mode" p-label="Modo de Leitura" [p-options]="modeOptions" [ngModel]="mode" (p-change)="mode = $event"></po-select>
          </div>
        </div>

        @if (mode === 'api') {
          <div class="po-row">
            <div class="po-md-6">
              <po-password name="apiKey" p-label="Google Sheets API Key" [(ngModel)]="apiKey"></po-password>
            </div>
          </div>
        }

        <div class="fp-mt-2 fp-actions-row">
          <po-button p-label="Carregar Prévia" p-kind="primary" (p-click)="loadPreview()"></po-button>
          <po-button p-label="Carregar Exemplo" (p-click)="loadSample()"></po-button>
          @if (previews().length > 0) {
            <po-button p-label="Exportar JSON" (p-click)="exportJson()"></po-button>
          }
        </div>
      </po-widget>

      @if (previews().length > 0) {
        <div class="po-row fp-mt-2 fp-mb-2">
          <div class="po-md-3">
            <po-widget p-title="Abas Lidas">
              <div class="fp-kpi-value">{{ summary().tabs }}</div>
            </po-widget>
          </div>
          <div class="po-md-3">
            <po-widget p-title="Linhas Válidas">
              <div class="fp-kpi-value">{{ summary().valid }} / {{ summary().rows }}</div>
            </po-widget>
          </div>
          <div class="po-md-3">
            <po-widget p-title="Receitas">
              <div class="fp-kpi-value fp-text-positive">{{ summary().income | currency:'BRL':'symbol':'1.2-2' }}</div>
            </po-widget>
          </div>
          <div class="po-md-3">
            <po-widget p-title="Despesas">
              <div class="fp-kpi-value fp-text-negative">{{ summary().expense | currency:'BRL':'symbol':'1.2-2' }}</div>
            </po-widget>
          </div>
        </div>

        <po-widget p-title="Prévia das Transações">
          <po-table
            [p-columns]="columns"
            [p-items]="previewRows()"
            [p-striped]="true"
          ></po-table>
        </po-widget>
      }
    </po-page-default>
  `,
})
export class MigracoesComponent {
  private readonly api = inject(FinanceApiService);
  private readonly notification = inject(PoNotificationService);

  readonly loading = signal(false);
  readonly previews = signal<TabPreview[]>([]);
  readonly previewRows = signal<any[]>([]);
  readonly summary = signal({ tabs: 0, rows: 0, valid: 0, income: 0, expense: 0 });

  spreadsheetId = DEFAULT_SPREADSHEET_ID;
  tabsText = DEFAULT_TABS.join(', ');
  mode: 'backend' | 'api' = 'backend';
  apiKey = '';
  mapping: ColumnMapping = { ...DEFAULT_MAPPING };

  readonly modeOptions: PoSelectOption[] = [
    { label: 'Migração direta (Backend)', value: 'backend' },
    { label: 'Google Sheets API Key', value: 'api' },
  ];

  readonly columns: PoTableColumn[] = [
    { property: 'tab', label: 'Aba' },
    { property: 'date', label: 'Data' },
    { property: 'description', label: 'Descrição' },
    { property: 'typeLabel', label: 'Tipo' },
    { property: 'category', label: 'Categoria' },
    { property: 'amount', label: 'Valor', type: 'currency', format: 'BRL' },
  ];

  private updateOutputs(out: TabPreview[]): void {
    this.previews.set(out);
    const totals = out.reduce(
      (acc, p) => ({
        tabs: acc.tabs + 1,
        rows: acc.rows + p.totalRows,
        valid: acc.valid + p.validRows,
        income: acc.income + p.totalIncome,
        expense: acc.expense + p.totalExpense,
      }),
      { tabs: 0, rows: 0, valid: 0, income: 0, expense: 0 }
    );
    this.summary.set(totals);
    this.previewRows.set(
      out.flatMap((p) =>
        p.rows.map((r) => ({
          tab: p.tab,
          date: r.date || '-',
          description: r.description || '-',
          typeLabel: r.type === 'income' ? 'Receita' : r.type === 'expense' ? 'Despesa' : '-',
          category: r.category || '-',
          amount: r.amount ?? 0,
        }))
      )
    );
  }

  loadSample(): void {
    const out = Object.entries(SAMPLE).map(([tab, csv]) => {
      const matrix = parseCsv(csv);
      const guessed = guessMapping(matrix[0] ?? []);
      return normalizeTab(tab, matrix, { ...this.mapping, ...guessed });
    });
    this.updateOutputs(out);
    this.notification.success('Exemplo carregado com sucesso!');
  }

  async loadPreview(): Promise<void> {
    const tabs = this.tabsText.split(/[,\n]/).map((t) => t.trim()).filter(Boolean);
    if (tabs.length === 0) {
      this.notification.warning('Informe ao menos uma aba (ex.: 01-2026).');
      return;
    }
    if (this.mode === 'api' && !this.apiKey.trim()) {
      this.notification.warning('Informe a Google Sheets API Key ou use o modo Backend.');
      return;
    }
    this.loading.set(true);
    try {
      const out: TabPreview[] = [];
      for (const tab of tabs) {
        try {
          if (this.mode === 'backend') {
            out.push(
              await fetchTabViaBackend(tab, this.spreadsheetId, this.mapping, (t, sid, tm) =>
                this.api.getMigrationSheetPreview(t, sid, tm)
              )
            );
          } else {
            const matrix = await fetchTabViaApi(this.spreadsheetId.trim(), tab, this.apiKey.trim());
            const guessed = guessMapping(matrix[0] ?? []);
            out.push(normalizeTab(tab, matrix, { ...this.mapping, ...guessed }));
          }
        } catch (err: any) {
          out.push({
            tab,
            headers: [],
            totalRows: 0,
            validRows: 0,
            totalIncome: 0,
            totalExpense: 0,
            rows: [],
            issues: [],
            error: err?.message || 'Erro ao ler aba',
          });
        }
      }
      this.updateOutputs(out);
      this.notification.success(`Prévia carregada (${out.length} abas).`);
    } catch (err: any) {
      this.notification.error(err?.message || 'Erro ao carregar prévia');
    } finally {
      this.loading.set(false);
    }
  }

  exportJson(): void {
    const previews = this.previews();
    downloadJson('migracao-financeiro.json', {
      spreadsheetId: this.spreadsheetId,
      exportedAt: new Date().toISOString(),
      tabs: previews.map((p) => ({ tab: p.tab, totalRows: p.totalRows, validRows: p.validRows })),
      items: buildMigrationPayload(previews),
    });
  }
}
