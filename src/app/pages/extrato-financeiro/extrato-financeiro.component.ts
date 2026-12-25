import { Component, OnInit, inject, signal } from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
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
} from '@po-ui/ng-components';
import { Account, ExtratoFinanceiro, FinanceApiService } from '../../core/finance-api.service';

@Component({
  selector: 'app-extrato-financeiro',
  standalone: true,
  imports: [FormsModule, PoPageModule, PoFieldModule, PoButtonModule, PoLoadingModule, PoTableModule],
  template: `
    <po-page-default
      p-title="Extrato financeiro"
      p-subtitle="Gera o extrato a partir das transações do tenant, em PDF com pdfmake"
    >
      @if (loading()) {
        <po-loading-overlay p-text="Gerando extrato financeiro..."></po-loading-overlay>
      }

      <div class="fp-transaction-bar fp-mb-2">
        <div class="fp-transaction-filter">
          <po-select
            name="selectedYear"
            p-label="Ano"
            [p-options]="yearOptions"
            [ngModel]="selectedYear"
            (p-change)="selectedYear = $event"
          ></po-select>
        </div>
        <div class="fp-transaction-filter fp-transaction-month">
          <po-select
            name="selectedMonth"
            p-label="Mês"
            [p-options]="monthOptions"
            [ngModel]="selectedMonth"
            (p-change)="selectedMonth = $event"
          ></po-select>
        </div>
        <div class="fp-transaction-filter">
          <po-select
            name="selectedAccount"
            p-label="Conta"
            [p-options]="accountOptions()"
            [ngModel]="selectedAccount"
            (p-change)="selectedAccount = $event"
          ></po-select>
        </div>
        <div class="fp-actions-row">
          <po-button
            p-label="Gerar extrato"
            p-kind="primary"
            [p-disabled]="loading()"
            (p-click)="generate()"
          ></po-button>
          @if (report()) {
            <po-button p-label="Baixar PDF" p-kind="secondary" (p-click)="download()"></po-button>
          }
        </div>
      </div>

      @if (error()) {
        <p class="fp-text-negative">{{ error() }}</p>
      }

      @if (report(); as data) {
        <div class="fp-transaction-bar fp-mb-2">
          <div class="fp-transaction-metric">
            <span>Período</span>
            <strong>{{ data.periodo }}</strong>
          </div>
          <div class="fp-transaction-metric">
            <span>Saldo anterior</span>
            <strong>{{ data.saldoAnterior }}</strong>
          </div>
          <div class="fp-transaction-metric">
            <span>Entradas</span>
            <strong class="fp-text-positive">{{ data.totalEntradas }}</strong>
          </div>
          <div class="fp-transaction-metric">
            <span>Saídas</span>
            <strong class="fp-text-negative">{{ data.totalSaidas }}</strong>
          </div>
          <div class="fp-transaction-metric">
            <span>Saldo final</span>
            <strong>{{ data.saldoFinal }}</strong>
          </div>
        </div>

        @if (data.items.length === 0) {
          <div class="fp-mb-2" style="padding:1rem;border-radius:4px;background:#f8fafc;color:#334155;border:1px solid #e2e8f0;">
            Nenhuma transação encontrada para o período selecionado. O PDF do extrato foi gerado mesmo assim.
          </div>
        } @else {
          <po-table [p-columns]="columns" [p-items]="data.items" [p-striped]="true"></po-table>
        }

        @if (pdfUrl()) {
          <iframe
            class="fp-mt-2"
            title="Extrato financeiro em PDF"
            [src]="pdfUrl()"
            style="width:100%;height:640px;border:1px solid #e2e8f0;border-radius:4px;background:#fff;"
          ></iframe>
        }
      }
    </po-page-default>
  `,
})
export class ExtratoFinanceiroComponent implements OnInit {
  private readonly api = inject(FinanceApiService);
  private readonly notification = inject(PoNotificationService);
  private readonly sanitizer = inject(DomSanitizer);

  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly report = signal<ExtratoFinanceiro | null>(null);
  readonly pdfUrl = signal<SafeResourceUrl | null>(null);
  readonly accountOptions = signal<PoSelectOption[]>([{ label: 'Todas as contas', value: 'all' }]);

  private readonly now = new Date();
  selectedYear = String(this.now.getFullYear());
  selectedMonth = String(this.now.getMonth() + 1).padStart(2, '0');
  selectedAccount = 'all';
  private objectUrl: string | null = null;

  readonly yearOptions: PoSelectOption[] = Array.from({ length: 7 }, (_, i) => {
    const year = this.now.getFullYear() - 3 + i;
    return { label: String(year), value: String(year) };
  });

  readonly monthOptions: PoSelectOption[] = [
    { label: 'Ano inteiro', value: '' },
    { label: 'Janeiro', value: '01' },
    { label: 'Fevereiro', value: '02' },
    { label: 'Março', value: '03' },
    { label: 'Abril', value: '04' },
    { label: 'Maio', value: '05' },
    { label: 'Junho', value: '06' },
    { label: 'Julho', value: '07' },
    { label: 'Agosto', value: '08' },
    { label: 'Setembro', value: '09' },
    { label: 'Outubro', value: '10' },
    { label: 'Novembro', value: '11' },
    { label: 'Dezembro', value: '12' },
  ];

  readonly columns: PoTableColumn[] = [
    { property: 'data', label: 'Data' },
    { property: 'descricao', label: 'Descrição' },
    { property: 'conta', label: 'Conta' },
    { property: 'categoria', label: 'Categoria' },
    { property: 'tipo', label: 'Tipo' },
    { property: 'entrada', label: 'Entrada' },
    { property: 'saida', label: 'Saída' },
    { property: 'saldo', label: 'Saldo' },
  ];

  ngOnInit(): void {
    this.loadAccounts();
  }

  async loadAccounts(): Promise<void> {
    try {
      const res = await this.api.listAccounts({ page: 1, pageSize: 100 });
      const options = (res.items || []).map((account: Account) => ({
        label: account.name,
        value: String(account.id),
      }));
      this.accountOptions.set([{ label: 'Todas as contas', value: 'all' }, ...options]);
    } catch (err: any) {
      this.notification.error(err?.error?.message || 'Erro ao carregar contas');
    }
  }

  async generate(): Promise<void> {
    this.loading.set(true);
    this.error.set(null);
    try {
      const month = this.selectedMonth ? Number(this.selectedMonth) : undefined;
      const accountId = this.selectedAccount && this.selectedAccount !== 'all' ? Number(this.selectedAccount) : undefined;
      const data = await this.api.generateExtrato(Number(this.selectedYear), month, accountId);
      this.report.set(data);
      this.showPdf(data.pdfBase64);
    } catch (err: any) {
      this.report.set(null);
      this.clearPdf();
      this.error.set(err?.error?.message || err?.message || 'Não foi possível gerar o extrato financeiro.');
    } finally {
      this.loading.set(false);
    }
  }

  download(): void {
    const data = this.report();
    if (!data) return;
    const link = document.createElement('a');
    link.href = this.objectUrl || `data:application/pdf;base64,${data.pdfBase64}`;
    link.download = data.fileName;
    link.click();
  }

  private showPdf(base64: string): void {
    this.clearPdf();
    const bytes = Uint8Array.from(atob(base64), (char) => char.charCodeAt(0));
    const blob = new Blob([bytes], { type: 'application/pdf' });
    this.objectUrl = URL.createObjectURL(blob);
    this.pdfUrl.set(this.sanitizer.bypassSecurityTrustResourceUrl(this.objectUrl));
  }

  private clearPdf(): void {
    if (this.objectUrl) URL.revokeObjectURL(this.objectUrl);
    this.objectUrl = null;
    this.pdfUrl.set(null);
  }
}
