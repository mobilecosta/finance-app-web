import { Component, OnInit, ViewChild, inject, signal } from '@angular/core';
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
} from '@po-ui/ng-components';
import { Account, FinanceApiService } from '../../core/finance-api.service';

@Component({
  selector: 'app-accounts',
  standalone: true,
  imports: [FormsModule, PoPageModule, PoTableModule, PoModalModule, PoFieldModule, PoButtonModule, PoLoadingModule],
  template: `
    <po-page-default
      p-title="Contas"
      p-subtitle="Gerencie suas contas bancárias"
      [p-actions]="pageActions"
    >
      @if (loading()) {
        <po-loading-overlay p-text="Carregando contas..."></po-loading-overlay>
      }

      <po-table
        [p-columns]="columns"
        [p-items]="items()"
        [p-striped]="true"
        [p-sort]="true"
      >
        <ng-template p-table-column-template p-property="actions" let-account>
          <div class="fp-table-actions">
            <po-button p-label="Visualizar" p-kind="secondary" (p-click)="openView(account)"></po-button>
            <po-button p-label="Alterar" p-kind="secondary" (p-click)="openEdit(account)"></po-button>
            <po-button p-label="Excluir" p-kind="secondary" [p-danger]="true" (p-click)="confirmDelete(account)"></po-button>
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
              name="accountsPage"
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
        #accountModal
        [p-title]="viewing() ? 'Visualizar Conta' : editingId() ? 'Alterar Conta' : 'Incluir Conta'"
        [p-primary-action]="viewing() ? closeAction : saveAction"
        [p-secondary-action]="cancelAction"
      >
        <po-input
          name="name"
          p-label="Nome"
          p-placeholder="Ex: Conta Corrente"
          [p-required]="true"
          [p-disabled]="viewing()"
          [(ngModel)]="form.name"
        ></po-input>

        <po-select
          name="type"
          p-label="Tipo"
          [p-options]="typeOptions"
          [p-disabled]="viewing()"
          [ngModel]="form.type"
          (p-change)="form.type = $event"
        ></po-select>

        <po-decimal
          name="balance"
          p-label="Saldo Inicial"
          [p-required]="true"
          [p-disabled]="viewing()"
          [(ngModel)]="form.balance"
        ></po-decimal>

        <po-input
          name="color"
          p-label="Cor (hex)"
          p-placeholder="#3b82f6"
          [p-disabled]="viewing()"
          [(ngModel)]="form.color"
        ></po-input>
      </po-modal>
    </po-page-default>
  `,
})
export class AccountsComponent implements OnInit {
  @ViewChild('accountModal') accountModal!: PoModalComponent;

  private readonly api = inject(FinanceApiService);
  private readonly notification = inject(PoNotificationService);
  private readonly dialog = inject(PoDialogService);

  readonly loading = signal(true);
  readonly editingId = signal<number | null>(null);
  readonly viewing = signal(false);
  readonly items = signal<any[]>([]);
  readonly page = signal(1);
  readonly hasNext = signal(false);
  readonly total = signal(0);
  readonly totalPages = signal(1);
  private readonly pageSize = 9;

  form = { name: '', type: 'checking', balance: 0, color: '#3b82f6', icon: 'wallet.pass' };

  readonly typeOptions: PoSelectOption[] = [
    { label: 'Corrente', value: 'checking' },
    { label: 'Poupança', value: 'savings' },
    { label: 'Crédito', value: 'credit' },
    { label: 'Investimento', value: 'investment' },
  ];

  readonly pageActions: PoPageAction[] = [
    { label: 'Incluir', icon: 'an an-plus', action: () => this.openCreate() },
  ];

  readonly columns: PoTableColumn[] = [
    { property: 'name', label: 'Nome' },
    { property: 'typeLabel', label: 'Tipo' },
    { property: 'balance', label: 'Saldo', type: 'currency', format: 'BRL' },
    {
      property: 'statusKey',
      label: 'Status',
      type: 'label',
      labels: [
        { value: 'active', color: 'color-11', label: 'Ativa' },
        { value: 'inactive', color: 'color-07', label: 'Inativa' },
      ],
    },
    { property: 'createdAtFormatted', label: 'Criada em' },
    { property: 'actions', label: 'Ações', type: 'columnTemplate', width: '360px' },
  ];

  readonly saveAction: PoModalAction = { label: 'Salvar', action: () => this.save() };
  readonly closeAction: PoModalAction = { label: 'Fechar', action: () => this.accountModal.close() };
  readonly cancelAction: PoModalAction = { label: 'Cancelar', action: () => this.accountModal.close() };

  ngOnInit(): void {
    this.loadAccounts();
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
    this.loadAccounts();
  }

  async loadAccounts(): Promise<void> {
    this.loading.set(true);
    try {
      const res = await this.api.listAccounts({ page: this.page(), pageSize: this.pageSize });
      this.hasNext.set(!!res.hasNext);
      const total = typeof res.total === 'number' ? res.total : (res.items || []).length;
      this.total.set(total);
      this.totalPages.set(
        typeof res.totalPages === 'number'
          ? Math.max(1, res.totalPages)
          : res.hasNext
            ? this.page() + 1
            : Math.max(1, this.page())
      );
      const typeMap: Record<string, string> = {
        checking: 'Corrente',
        savings: 'Poupança',
        credit: 'Crédito',
        investment: 'Investimento',
      };
      this.items.set(
        (res.items || []).map((a) => ({
          ...a,
          typeLabel: typeMap[a.type] || a.type,
          statusKey: a.isActive ? 'active' : 'inactive',
          createdAtFormatted: a.createdAt ? new Date(a.createdAt).toLocaleDateString('pt-BR') : '-',
          actions: a,
          _raw: a,
        }))
      );
    } catch (err: any) {
      this.notification.error(err?.error?.message || err?.error?.error || 'Erro ao carregar contas');
    } finally {
      this.loading.set(false);
    }
  }

  openCreate(): void {
    this.viewing.set(false);
    this.editingId.set(null);
    this.form = { name: '', type: 'checking', balance: 0, color: '#3b82f6', icon: 'wallet.pass' };
    this.accountModal.open();
  }

  openView(account: Account): void {
    this.fillForm(account);
    this.viewing.set(true);
    this.accountModal.open();
  }

  openEdit(account: Account): void {
    this.fillForm(account);
    this.viewing.set(false);
    this.accountModal.open();
  }

  private fillForm(account: Account): void {
    this.editingId.set(account.id);
    this.form = {
      name: account.name,
      type: account.type,
      balance: Number(account.balance),
      color: account.color,
      icon: account.icon,
    };
  }

  async save(): Promise<void> {
    if (this.viewing()) return;
    if (!this.form.name.trim()) {
      this.notification.warning('Informe o nome da conta.');
      return;
    }
    try {
      const id = this.editingId();
      if (id) {
        await this.api.updateAccount(id, { ...this.form, balance: Number(this.form.balance) });
        this.notification.success('Conta atualizada!');
      } else {
        await this.api.createAccount({ ...this.form, balance: Number(this.form.balance) });
        this.notification.success('Conta criada!');
      }
      this.accountModal.close();
      this.loadAccounts();
    } catch (err: any) {
      this.notification.error(err?.error?.message || err?.error?.error || 'Erro ao salvar conta');
    }
  }

  confirmDelete(account: Account): void {
    this.dialog.confirm({
      title: 'Confirmar exclusão',
      message: `Deseja excluir a conta "${account.name}"?`,
      confirm: async () => {
        try {
          await this.api.deleteAccount(account.id);
          this.notification.success('Conta excluída.');
          this.loadAccounts();
        } catch (err: any) {
          this.notification.error(err?.error?.message || err?.error?.error || 'Erro ao excluir conta');
        }
      },
    });
  }
}
