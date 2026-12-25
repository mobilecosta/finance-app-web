import { Component, OnInit, inject, signal } from '@angular/core';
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
import { FinanceApiService } from '../../core/finance-api.service';

const MONTHS = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
];

@Component({
  selector: 'app-saldos-financeiros',
  standalone: true,
  imports: [FormsModule, PoPageModule, PoTableModule, PoFieldModule, PoButtonModule, PoLoadingModule],
  template: `
    <po-page-default
      p-title="Saldos financeiros"
      p-subtitle="Consulta dos saldos gravados por competência"
    >
      @if (loading()) {
        <po-loading-overlay p-text="Carregando saldos financeiros..."></po-loading-overlay>
      }

      @if (!loading() && total() === 0) {
        <div class="fp-mb-2" style="padding:1rem;border-radius:4px;background:#f8fafc;color:#334155;border:1px solid #e2e8f0;">
          Nenhum saldo financeiro encontrado.
        </div>
      }

      <po-table
        [p-columns]="columns"
        [p-items]="items()"
        [p-striped]="true"
        [p-sort]="true"
      ></po-table>

      <div class="fp-mt-2 fp-flex-between">
        <span class="po-font-text-small">
          Página {{ page() }} de {{ totalPages() }}@if (total() > 0) { — {{ total() }} registros }
        </span>
        <div class="fp-actions-row">
          <po-button
            p-label="Primeira"
            [p-disabled]="page() <= 1"
            (p-click)="changePage(1)"
          ></po-button>
          <po-button
            p-label="Anterior"
            [p-disabled]="page() <= 1"
            (p-click)="changePage(page() - 1)"
          ></po-button>
          <div class="fp-page-select">
            <po-select
              name="saldosPage"
              p-label="Página"
              [p-options]="pageOptions()"
              [ngModel]="pageValue()"
              (p-change)="changePage($event)"
            ></po-select>
          </div>
          <po-button
            p-label="Próximo"
            [p-disabled]="page() >= totalPages()"
            (p-click)="changePage(page() + 1)"
          ></po-button>
          <po-button
            p-label="Última"
            [p-disabled]="page() >= totalPages()"
            (p-click)="changePage(totalPages())"
          ></po-button>
        </div>
      </div>
    </po-page-default>
  `,
})
export class SaldosFinanceirosComponent implements OnInit {
  private readonly api = inject(FinanceApiService);
  private readonly notification = inject(PoNotificationService);

  readonly loading = signal(true);
  readonly items = signal<any[]>([]);
  readonly page = signal(1);
  readonly total = signal(0);
  readonly totalPages = signal(1);
  private readonly pageSize = 10;

  readonly columns: PoTableColumn[] = [
    { property: 'ano', label: 'Ano' },
    { property: 'mesLabel', label: 'Mês' },
    { property: 'totalEntradas', label: 'Entradas', type: 'currency', format: 'BRL' },
    { property: 'totalSaidas', label: 'Saídas', type: 'currency', format: 'BRL' },
    { property: 'saldoAnterior', label: 'Saldo anterior', type: 'currency', format: 'BRL' },
    { property: 'saldo', label: 'Saldo', type: 'currency', format: 'BRL' },
  ];

  ngOnInit(): void {
    this.loadSaldos();
  }

  pageValue(): string {
    return String(this.page());
  }

  pageOptions(): PoSelectOption[] {
    return Array.from({ length: Math.max(1, this.totalPages()) }, (_, index) => ({
      label: String(index + 1),
      value: String(index + 1),
    }));
  }

  changePage(newPage: number | string): void {
    const requested = Number(newPage);
    const page = Math.min(this.totalPages(), Math.max(1, Number.isFinite(requested) ? requested : 1));
    if (page === this.page()) return;
    this.page.set(page);
    this.loadSaldos();
  }

  async loadSaldos(): Promise<void> {
    this.loading.set(true);
    try {
      const res = await this.api.listSaldosFinanceiros({ page: this.page(), pageSize: this.pageSize });
      const total = typeof res.total === 'number' ? res.total : (res.items || []).length;
      this.total.set(total);
      this.totalPages.set(
        typeof res.totalPages === 'number'
          ? Math.max(1, res.totalPages)
          : res.hasNext
            ? this.page() + 1
            : Math.max(1, this.page())
      );
      this.items.set(
        (res.items || []).map((row) => ({
          ...row,
          mesLabel: MONTHS[row.mes - 1] || String(row.mes),
        }))
      );
    } catch (err: any) {
      this.items.set([]);
      this.total.set(0);
      this.totalPages.set(1);
      this.notification.error(err?.error?.message || err?.error?.error || 'Erro ao carregar saldos financeiros');
    } finally {
      this.loading.set(false);
    }
  }
}
