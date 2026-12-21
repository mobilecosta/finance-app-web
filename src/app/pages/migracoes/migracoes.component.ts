import { Component, OnInit, inject, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  PoButtonModule,
  PoDialogService,
  PoFieldModule,
  PoLoadingModule,
  PoNotificationService,
  PoPageModule,
  PoSelectOption,
  PoTableColumn,
  PoTableModule,
  PoWidgetModule,
} from '@po-ui/ng-components';
import { Account, Category, FinanceApiService } from '../../core/finance-api.service';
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
  firstWordFromDescription,
  guessMapping,
  normalizeMigrationCategoryName,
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
      p-subtitle="Prévia e importação dos dados da planilha do Google para a tabela de transações"
    >
      @if (loading() || importing()) {
        <po-loading-overlay
          [p-text]="importing() ? importProgressText() : 'Carregando prévia da planilha...'"
        ></po-loading-overlay>
      }

      <po-widget p-title="Origem dos dados" class="fp-mb-2">
        <div class="po-row">
          <div class="po-md-5">
            <po-input name="spreadsheetId" p-label="Spreadsheet ID" [(ngModel)]="spreadsheetId"></po-input>
          </div>
          <div class="po-md-4">
            <po-input
              name="tabsText"
              p-label="Abas (separadas por vírgula)"
              [(ngModel)]="tabsText"
              (p-change)="onTabsTextChange($event)"
            ></po-input>
          </div>
          <div class="po-md-3">
            <po-select
              name="mode"
              p-label="Modo de Leitura"
              [p-options]="modeOptions"
              [ngModel]="mode"
              (p-change)="mode = $event"
            ></po-select>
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

        <po-widget p-title="Incluir na tabela Transactions" class="fp-mb-2">
          <div class="po-row" style="align-items:flex-end;">
            <div class="po-md-4">
              <po-select
                name="targetAccountId"
                p-label="Conta de Destino"
                [p-options]="accountOptions()"
                [p-required]="true"
                [ngModel]="targetAccountId"
                (p-change)="targetAccountId = $event"
              ></po-select>
            </div>
            <div class="po-md-4">
              <po-select
                name="defaultCategoryId"
                p-label="Categoria Padrão (quando vazia na planilha)"
                [p-options]="categoryOptions()"
                [ngModel]="defaultCategoryId"
                (p-change)="defaultCategoryId = $event"
              ></po-select>
            </div>
            <div class="po-md-4" style="padding-bottom:0.5rem;">
              <po-button
                p-label="Incluir em Transações"
                p-kind="primary"
                p-icon="an an-database"
                [p-disabled]="importing() || summary().valid === 0"
                (p-click)="confirmImport()"
              ></po-button>
            </div>
          </div>
          @if (importSummary()) {
            <p class="po-font-text-small fp-mt-2">{{ importSummary() }}</p>
          }
        </po-widget>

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
export class MigracoesComponent implements OnInit {
  private readonly api = inject(FinanceApiService);
  private readonly notification = inject(PoNotificationService);
  private readonly dialog = inject(PoDialogService);

  readonly loading = signal(false);
  readonly importing = signal(false);
  readonly importProgressText = signal('Importando transações...');
  readonly importSummary = signal('');
  readonly previews = signal<TabPreview[]>([]);
  readonly previewRows = signal<any[]>([]);
  readonly summary = signal({ tabs: 0, rows: 0, valid: 0, income: 0, expense: 0 });
  readonly accountOptions = signal<PoSelectOption[]>([]);
  readonly categoryOptions = signal<PoSelectOption[]>([]);

  private accounts: Account[] = [];
  private categories: Category[] = [];
  private lastSavedTabsText = '';

  spreadsheetId = DEFAULT_SPREADSHEET_ID;
  tabsText = DEFAULT_TABS.join(', ');
  mode: 'backend' | 'api' = 'backend';
  apiKey = '';
  targetAccountId = '';
  defaultCategoryId = '';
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

  ngOnInit(): void {
    this.loadTargets();
    this.loadSavedTabsText();
  }

  private async loadSavedTabsText(): Promise<void> {
    try {
      const res = await this.api.getMigrationTabsSetting();
      const saved = (res?.tabsText || '').trim();
      if (saved) {
        this.tabsText = saved;
        this.lastSavedTabsText = saved;
      } else {
        this.lastSavedTabsText = this.tabsText.trim();
      }
    } catch {
      this.lastSavedTabsText = this.tabsText.trim();
    }
  }

  async onTabsTextChange(value: string): Promise<void> {
    const trimmed = String(value ?? this.tabsText ?? '').trim();
    if (!trimmed || trimmed === this.lastSavedTabsText) {
      return;
    }
    try {
      await this.api.saveMigrationTabsSetting(trimmed);
      this.lastSavedTabsText = trimmed;
      this.notification.success('Abas da migração salvas nas configurações.');
    } catch {
      this.notification.warning('Não foi possível salvar as abas no servidor.');
    }
  }

  private async loadTargets(): Promise<void> {
    try {
      const [accRes, catRes] = await Promise.all([
        this.api.listAccounts({ pageSize: 100 }),
        this.api.listCategories({ pageSize: 100 }),
      ]);
      this.accounts = accRes.items || [];
      this.categories = catRes.items || [];
      this.accountOptions.set(this.accounts.map((a) => ({ label: a.name, value: String(a.id) })));
      this.categoryOptions.set(this.categories.map((c) => ({ label: c.name, value: String(c.id) })));
      if (!this.targetAccountId && this.accounts[0]) {
        this.targetAccountId = String(this.accounts[0].id);
      }
      if (!this.defaultCategoryId && this.categories[0]) {
        this.defaultCategoryId = String(this.categories[0].id);
      }
    } catch {
      // ignore initial target load error
    }
  }

  private updateOutputs(out: TabPreview[]): void {
    this.previews.set(out);
    this.importSummary.set('');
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
    void this.onTabsTextChange(this.tabsText);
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

  confirmImport(): void {
    const items = buildMigrationPayload(this.previews());
    if (items.length === 0) {
      this.notification.warning('Não há transações válidas para incluir.');
      return;
    }
    if (!this.targetAccountId) {
      this.notification.warning('Selecione uma Conta de Destino (ou crie uma em Contas antes de importar).');
      return;
    }
    this.dialog.confirm({
      title: 'Confirmar inclusão em Transações',
      message:
        this.mode === 'backend'
          ? `Deseja incluir ${items.length} transações válidas na tabela transactions? As categorias serão criadas automaticamente a partir da primeira palavra da descrição/histórico.`
          : `Deseja incluir ${items.length} transações válidas na tabela transactions? Categorias inexistentes serão criadas automaticamente.`,
      confirm: () => this.importToTransactions(),
    });
  }

  private async importToTransactions(): Promise<void> {
    const items = buildMigrationPayload(this.previews());
    const accountId = Number(this.targetAccountId);
    const categoryCache = new Map<string, number>();
    for (const c of this.categories) {
      categoryCache.set(c.name.trim().toLowerCase(), c.id);
      const normalized = normalizeMigrationCategoryName(c.name).toLowerCase();
      if (normalized && !categoryCache.has(normalized)) {
        categoryCache.set(normalized, c.id);
      }
    }

    this.importing.set(true);
    let inserted = 0;
    let failed = 0;

    try {
      for (let i = 0; i < items.length; i++) {
        const item = items[i];
        this.importProgressText.set(`Importando ${i + 1} de ${items.length} transações...`);
        try {
          let categoryId: number | undefined;
          const rawCatName =
            this.mode === 'backend'
              ? firstWordFromDescription(item.description) || (item.category || '').trim()
              : (item.category || '').trim();
          const catName = normalizeMigrationCategoryName(rawCatName);
          if (catName) {
            const key = catName.toLowerCase();
            categoryId = categoryCache.get(key);
            if (!categoryId) {
              const created = await this.api.createCategory({
                name: catName,
                type: item.type,
                color: '#3b82f6',
                icon: 'tag.fill',
              });
              categoryId = created.id;
              categoryCache.set(key, created.id);
              this.categories.push(created);
            }
          } else if (this.defaultCategoryId) {
            categoryId = Number(this.defaultCategoryId);
          } else {
            const fallbackName = 'Importação';
            const key = fallbackName.toLowerCase();
            categoryId = categoryCache.get(key);
            if (!categoryId) {
              const created = await this.api.createCategory({
                name: fallbackName,
                type: 'both',
                color: '#3b82f6',
                icon: 'tag.fill',
              });
              categoryId = created.id;
              categoryCache.set(key, created.id);
              this.categories.push(created);
            }
          }

          const validStatus: 'completed' | 'pending' | 'cancelled' =
            item.status === 'pending' || item.status === 'cancelled' ? item.status : 'completed';

          await this.api.createTransaction({
            accountId,
            categoryId,
            type: item.type,
            amount: item.amount,
            description: item.description || `Importado (${item.tab})`,
            date: item.date,
            status: validStatus,
          });
          inserted++;
        } catch {
          failed++;
        }
      }

      this.categoryOptions.set(this.categories.map((c) => ({ label: c.name, value: String(c.id) })));
      const msg =
        failed === 0
          ? `${inserted} transações incluídas com sucesso na tabela transactions!`
          : `${inserted} transações incluídas e ${failed} falharam.`;
      this.importSummary.set(msg);
      if (failed === 0) {
        this.notification.success(msg);
      } else {
        this.notification.warning(msg);
      }
    } finally {
      this.importing.set(false);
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
