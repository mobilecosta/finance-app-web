import { Component, OnInit, ViewChild, inject, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  PoButtonModule,
  PoDialogService,
  PoFieldModule,
  PoLoadingModule,
  PoModalAction,
  PoModalComponent,
  PoModalModule,
  PoNotificationService,
  PoPageAction,
  PoPageModule,
  PoSelectOption,
  PoTableColumn,
  PoTableModule,
  PoWidgetModule,
} from '@po-ui/ng-components';
import {
  Account,
  Category,
  FinanceApiService,
  SaldoFinanceiro,
  Transaction,
} from '../../core/finance-api.service';

@Component({
  selector: 'app-transactions',
  standalone: true,
  imports: [
    CurrencyPipe,
    FormsModule,
    PoPageModule,
    PoTableModule,
    PoModalModule,
    PoFieldModule,
    PoButtonModule,
    PoLoadingModule,
    PoWidgetModule,
  ],
  template: `
    <po-page-default
      p-title="Transações"
      p-subtitle="Gerencie suas transações financeiras"
      [p-actions]="pageActions"
    >
      @if (loading()) {
        <po-loading-overlay p-text="Carregando transações..."></po-loading-overlay>
      }

      <div class="po-row fp-mb-2" style="align-items:flex-end;">
        <div class="po-md-2 po-sm-6">
          <po-select
            name="selectedYear"
            p-label="Ano"
            [p-options]="yearOptions"
            [ngModel]="selectedYear"
            (p-change)="onYearChange($event)"
          ></po-select>
        </div>
        <div class="po-md-3 po-sm-6">
          <po-select
            name="selectedMonth"
            p-label="Mês"
            [p-options]="monthOptions"
            [ngModel]="selectedMonth"
            (p-change)="onMonthChange($event)"
          ></po-select>
        </div>
      </div>

      @if (saldo(); as s) {
        <div class="po-row fp-mb-2">
          <div class="po-md-3 po-sm-6">
            <po-widget p-title="Saldo anterior">
              <div class="fp-kpi-value">{{ s.saldoAnterior | currency:'BRL':'symbol':'1.2-2' }}</div>
            </po-widget>
          </div>
          <div class="po-md-3 po-sm-6">
            <po-widget p-title="Entradas">
              <div class="fp-kpi-value fp-text-positive">{{ s.totalEntradas | currency:'BRL':'symbol':'1.2-2' }}</div>
            </po-widget>
          </div>
          <div class="po-md-3 po-sm-6">
            <po-widget p-title="Saídas">
              <div class="fp-kpi-value fp-text-negative">{{ s.totalSaidas | currency:'BRL':'symbol':'1.2-2' }}</div>
            </po-widget>
          </div>
          <div class="po-md-3 po-sm-6">
            <po-widget p-title="Saldo">
              <div class="fp-kpi-value">{{ s.saldo | currency:'BRL':'symbol':'1.2-2' }}</div>
            </po-widget>
          </div>
        </div>
      }

      @if (!loading() && tableItems().length === 0) {
        <div class="fp-mb-2" style="padding:1rem;border-radius:4px;background:#f8fafc;color:#334155;border:1px solid #e2e8f0;">
          Nenhuma transação encontrada para o ano e mês selecionados.
        </div>
      }

      <po-table
        [p-columns]="columns"
        [p-items]="tableItems()"
        [p-striped]="true"
        [p-sort]="true"
      >
        <ng-template p-table-column-template p-property="actions" let-transaction>
          <div class="fp-actions-row">
            <po-button p-label="Visualizar" p-kind="secondary" (p-click)="openView(transaction)"></po-button>
            <po-button p-label="Alterar" p-kind="secondary" (p-click)="openEdit(transaction)"></po-button>
            <po-button p-label="Excluir" p-kind="secondary" [p-danger]="true" (p-click)="confirmDelete(transaction)"></po-button>
          </div>
        </ng-template>
      </po-table>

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
              name="transactionsPage"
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

      <po-modal
        #txModal
        [p-title]="viewing() ? 'Visualizar Transação' : editingId() ? 'Alterar Transação' : 'Incluir Transação'"
        [p-primary-action]="viewing() ? closeAction : saveAction"
        [p-secondary-action]="cancelAction"
      >
        <div class="po-row">
          <div class="po-md-6">
            <po-select
              name="type"
              p-label="Tipo"
              [p-options]="typeOptions"
              [p-disabled]="viewing()"
              [ngModel]="form.type"
              (p-change)="form.type = $event"
            ></po-select>
          </div>
          <div class="po-md-6">
            <po-decimal
              name="amount"
              p-label="Valor"
              [p-required]="true"
              [p-disabled]="viewing()"
              [(ngModel)]="form.amount"
            ></po-decimal>
          </div>
        </div>

        <po-input
          name="description"
          p-label="Descrição"
          p-placeholder="Descrição da transação"
          [p-disabled]="viewing()"
          [(ngModel)]="form.description"
        ></po-input>

        <div class="po-row">
          <div class="po-md-6">
            <po-datepicker
              name="date"
              p-label="Data"
              [p-required]="true"
              [p-disabled]="viewing()"
              [(ngModel)]="form.date"
            ></po-datepicker>
          </div>
          <div class="po-md-6">
            <po-select
              name="status"
              p-label="Status"
              [p-options]="statusOptions"
              [p-disabled]="viewing()"
              [ngModel]="form.status"
              (p-change)="form.status = $event"
            ></po-select>
          </div>
        </div>

        <div class="po-row">
          <div class="po-md-6">
            <po-select
              name="categoryId"
              p-label="Categoria"
              [p-options]="categoryOptions()"
              [p-required]="true"
              [p-disabled]="viewing()"
              [ngModel]="form.categoryId"
              (p-change)="form.categoryId = $event"
            ></po-select>
          </div>
          <div class="po-md-6">
            <po-select
              name="accountId"
              p-label="Conta"
              [p-options]="accountOptions()"
              [p-required]="true"
              [p-disabled]="viewing()"
              [ngModel]="form.accountId"
              (p-change)="form.accountId = $event"
            ></po-select>
          </div>
        </div>
      </po-modal>
    </po-page-default>
  `,
})
export class TransactionsComponent implements OnInit {
  @ViewChild('txModal') txModal!: PoModalComponent;

  private readonly api = inject(FinanceApiService);
  private readonly notification = inject(PoNotificationService);
  private readonly dialog = inject(PoDialogService);

  readonly loading = signal(true);
  readonly page = signal(1);
  readonly hasNext = signal(false);
  readonly total = signal(0);
  readonly totalPages = signal(1);
  readonly editingId = signal<number | null>(null);
  readonly viewing = signal(false);
  readonly tableItems = signal<any[]>([]);
  readonly saldo = signal<SaldoFinanceiro | null>(null);
  readonly categoryOptions = signal<PoSelectOption[]>([]);
  readonly accountOptions = signal<PoSelectOption[]>([]);

  private categories: Category[] = [];
  private accounts: Account[] = [];
  private readonly now = new Date();
  selectedYear = String(this.now.getFullYear());
  selectedMonth = String(this.now.getMonth() + 1).padStart(2, '0');

  readonly yearOptions: PoSelectOption[] = Array.from({ length: 7 }, (_, i) => {
    const y = this.now.getFullYear() - 3 + i;
    return { label: String(y), value: String(y) };
  });

  readonly monthOptions: PoSelectOption[] = [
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

  form = {
    type: 'expense' as 'income' | 'expense',
    amount: 0,
    description: '',
    date: new Date().toISOString().split('T')[0],
    status: 'completed' as 'completed' | 'pending' | 'cancelled',
    categoryId: '',
    accountId: '',
  };

  readonly typeOptions: PoSelectOption[] = [
    { label: 'Despesa', value: 'expense' },
    { label: 'Receita', value: 'income' },
  ];

  readonly statusOptions: PoSelectOption[] = [
    { label: 'Concluído', value: 'completed' },
    { label: 'Pendente', value: 'pending' },
    { label: 'Cancelado', value: 'cancelled' },
  ];

  readonly pageActions: PoPageAction[] = [
    { label: 'Incluir', icon: 'an an-plus', action: () => this.openCreate() },
    { label: 'Recompor saldos', icon: 'an an-arrows-clockwise', action: () => this.confirmRecompose() },
  ];

  readonly columns: PoTableColumn[] = [
    { property: 'description', label: 'Descrição' },
    { property: 'typeLabel', label: 'Tipo' },
    { property: 'categoryName', label: 'Categoria' },
    { property: 'dateFormatted', label: 'Data' },
    {
      property: 'status',
      label: 'Status',
      type: 'label',
      labels: [
        { value: 'completed', color: 'color-11', label: 'Concluído' },
        { value: 'pending', color: 'color-08', label: 'Pendente' },
        { value: 'cancelled', color: 'color-07', label: 'Cancelado' },
      ],
    },
    { property: 'amount', label: 'Valor', type: 'currency', format: 'BRL' },
    { property: 'actions', label: 'Ações', type: 'columnTemplate', width: '320px' },
  ];

  readonly saveAction: PoModalAction = {
    label: 'Salvar',
    action: () => this.save(),
  };

  readonly closeAction: PoModalAction = {
    label: 'Fechar',
    action: () => this.txModal.close(),
  };

  readonly cancelAction: PoModalAction = {
    label: 'Cancelar',
    action: () => this.txModal.close(),
  };

  ngOnInit(): void {
    this.loadData();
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
    this.loadData();
  }

  onYearChange(year: string): void {
    this.selectedYear = year;
    this.page.set(1);
    this.loadData();
  }

  onMonthChange(month: string): void {
    this.selectedMonth = month;
    this.page.set(1);
    this.loadData();
  }

  async loadData(): Promise<void> {
    this.loading.set(true);
    try {
      const year = Number(this.selectedYear);
      const month = Number(this.selectedMonth);
      const [txRes, catRes, accRes, saldoRes] = await Promise.all([
        this.api.listTransactions({
          page: this.page(),
          pageSize: 10,
          year,
          month,
        }),
        this.api.listCategories({ pageSize: 100 }),
        this.api.listAccounts({ pageSize: 100 }),
        this.api.getSaldoFinanceiro(year, month).catch(() => null),
      ]);
      this.categories = catRes.items || [];
      this.accounts = accRes.items || [];
      this.saldo.set(saldoRes || txRes.saldoFinanceiro || null);
      this.hasNext.set(!!txRes.hasNext);
      const total = typeof txRes.total === 'number' ? txRes.total : (txRes.items || []).length;
      this.total.set(total);
      this.totalPages.set(
        typeof txRes.totalPages === 'number'
          ? Math.max(1, txRes.totalPages)
          : txRes.hasNext
            ? this.page() + 1
            : Math.max(1, this.page())
      );
      this.categoryOptions.set(this.categories.map((c) => ({ label: c.name, value: String(c.id) })));
      this.accountOptions.set(this.accounts.map((a) => ({ label: a.name, value: String(a.id) })));
      this.tableItems.set(
        (txRes.items || []).map((tx) => ({
          ...tx,
          description: tx.description || '-',
          typeLabel: tx.type === 'income' ? 'Receita' : 'Despesa',
          categoryName: this.categories.find((c) => c.id === tx.categoryId)?.name || '-',
          dateFormatted: tx.date ? new Date(tx.date).toLocaleDateString('pt-BR') : '-',
          actions: tx,
          _raw: tx,
        }))
      );
    } catch (err: any) {
      this.notification.error(err?.error?.message || err?.error?.error || 'Erro ao carregar transações');
    } finally {
      this.loading.set(false);
    }
  }

  confirmRecompose(): void {
    this.dialog.confirm({
      title: 'Recompor saldos',
      message: 'Os saldos serão recalculados a partir da soma das transações e gravados novamente. Continuar?',
      confirm: () => this.recomposeSaldos(),
    });
  }

  async recomposeSaldos(): Promise<void> {
    this.loading.set(true);
    try {
      const result = await this.api.recomposeSaldosFinanceiros();
      this.notification.success(
        result.competencias === 1
          ? 'Saldos recompostos para 1 competência.'
          : `Saldos recompostos para ${result.competencias} competências.`
      );
      await this.loadData();
    } catch (err: any) {
      this.notification.error(err?.error?.message || err?.error?.error || 'Erro ao recompor saldos');
      this.loading.set(false);
    }
  }

  openCreate(): void {
    this.viewing.set(false);
    this.editingId.set(null);
    this.form = {
      type: 'expense',
      amount: 0,
      description: '',
      date: new Date().toISOString().split('T')[0],
      status: 'completed',
      categoryId: this.categories[0] ? String(this.categories[0].id) : '',
      accountId: this.accounts[0] ? String(this.accounts[0].id) : '',
    };
    this.txModal.open();
  }

  openView(tx: Transaction): void {
    this.fillForm(tx);
    this.viewing.set(true);
    this.txModal.open();
  }

  openEdit(tx: Transaction): void {
    this.fillForm(tx);
    this.viewing.set(false);
    this.txModal.open();
  }

  private fillForm(tx: Transaction): void {
    this.editingId.set(tx.id);
    this.form = {
      type: tx.type,
      amount: Number(tx.amount),
      description: tx.description || '',
      date: tx.date,
      status: tx.status,
      categoryId: String(tx.categoryId),
      accountId: String(tx.accountId),
    };
  }

  async save(): Promise<void> {
    if (this.viewing()) return;
    if (!this.form.amount || !this.form.categoryId || !this.form.accountId) {
      this.notification.warning('Preencha valor, categoria e conta.');
      return;
    }
    const payload = {
      type: this.form.type,
      amount: Number(this.form.amount),
      description: this.form.description,
      date: String(this.form.date).slice(0, 10),
      status: this.form.status,
      categoryId: Number(this.form.categoryId),
      accountId: Number(this.form.accountId),
    };
    try {
      const id = this.editingId();
      if (id) {
        await this.api.updateTransaction(id, payload);
        this.notification.success('Transação atualizada!');
      } else {
        await this.api.createTransaction(payload);
        this.notification.success('Transação criada!');
      }
      this.txModal.close();
      this.loadData();
    } catch (err: any) {
      this.notification.error(err?.error?.message || 'Erro ao salvar transação');
    }
  }

  confirmDelete(tx: Transaction): void {
    this.dialog.confirm({
      title: 'Confirmar exclusão',
      message: 'Tem certeza que deseja excluir esta transação? Esta ação não pode ser desfeita.',
      confirm: async () => {
        try {
          await this.api.deleteTransaction(tx.id);
          this.notification.success('Transação excluída.');
          this.loadData();
        } catch (err: any) {
          this.notification.error(err?.error?.message || 'Erro ao excluir transação');
        }
      },
    });
  }
}
