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
import { Category, FinanceApiService } from '../../core/finance-api.service';

@Component({
  selector: 'app-categories',
  standalone: true,
  imports: [FormsModule, PoPageModule, PoTableModule, PoModalModule, PoFieldModule, PoButtonModule, PoLoadingModule],
  template: `
    <po-page-default
      p-title="Categorias"
      p-subtitle="Organize suas transações por categorias"
      [p-actions]="pageActions"
    >
      @if (loading()) {
        <po-loading-overlay p-text="Carregando categorias..."></po-loading-overlay>
      }

      <po-table
        [p-columns]="columns"
        [p-items]="items()"
        [p-striped]="true"
        [p-sort]="true"
      >
        <ng-template p-table-column-template p-property="actions" let-category>
          <div class="fp-table-actions">
            <po-button p-label="Visualizar" p-kind="secondary" (p-click)="openView(category)"></po-button>
            <po-button p-label="Alterar" p-kind="secondary" (p-click)="openEdit(category)"></po-button>
            <po-button p-label="Excluir" p-kind="secondary" [p-danger]="true" (p-click)="confirmDelete(category)"></po-button>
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
              name="categoriesPage"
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
        #categoryModal
        [p-title]="viewing() ? 'Visualizar Categoria' : editingId() ? 'Alterar Categoria' : 'Incluir Categoria'"
        [p-primary-action]="viewing() ? closeAction : saveAction"
        [p-secondary-action]="cancelAction"
      >
        <po-input
          name="name"
          p-label="Nome"
          p-placeholder="Ex: Alimentação"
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
export class CategoriesComponent implements OnInit {
  @ViewChild('categoryModal') categoryModal!: PoModalComponent;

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

  form = { name: '', type: 'expense' as 'income' | 'expense' | 'both', color: '#3b82f6', icon: 'tag.fill' };

  readonly typeOptions: PoSelectOption[] = [
    { label: 'Despesa', value: 'expense' },
    { label: 'Receita', value: 'income' },
    { label: 'Ambos', value: 'both' },
  ];

  readonly pageActions: PoPageAction[] = [
    { label: 'Incluir', icon: 'an an-plus', action: () => this.openCreate() },
  ];

  readonly columns: PoTableColumn[] = [
    { property: 'name', label: 'Nome' },
    { property: 'typeLabel', label: 'Tipo' },
    { property: 'color', label: 'Cor' },
    {
      property: 'statusKey',
      label: 'Status',
      type: 'label',
      labels: [
        { value: 'active', color: 'color-11', label: 'Ativa' },
        { value: 'inactive', color: 'color-07', label: 'Inativa' },
      ],
    },
    { property: 'actions', label: 'Ações', type: 'columnTemplate', width: '360px' },
  ];

  readonly saveAction: PoModalAction = { label: 'Salvar', action: () => this.save() };
  readonly closeAction: PoModalAction = { label: 'Fechar', action: () => this.categoryModal.close() };
  readonly cancelAction: PoModalAction = { label: 'Cancelar', action: () => this.categoryModal.close() };

  ngOnInit(): void {
    this.loadCategories();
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
    this.loadCategories();
  }

  async loadCategories(): Promise<void> {
    this.loading.set(true);
    try {
      const res = await this.api.listCategories({ page: this.page(), pageSize: this.pageSize });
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
      const typeMap: Record<string, string> = { income: 'Receita', expense: 'Despesa', both: 'Ambos' };
      this.items.set(
        (res.items || []).map((c) => ({
          ...c,
          typeLabel: typeMap[c.type] || c.type,
          statusKey: c.isActive ? 'active' : 'inactive',
          actions: c,
          _raw: c,
        }))
      );
    } catch (err: any) {
      this.notification.error(err?.error?.message || err?.error?.error || 'Erro ao carregar categorias');
    } finally {
      this.loading.set(false);
    }
  }

  openCreate(): void {
    this.viewing.set(false);
    this.editingId.set(null);
    this.form = { name: '', type: 'expense', color: '#3b82f6', icon: 'tag.fill' };
    this.categoryModal.open();
  }

  openView(cat: Category): void {
    this.fillForm(cat);
    this.viewing.set(true);
    this.categoryModal.open();
  }

  openEdit(cat: Category): void {
    this.fillForm(cat);
    this.viewing.set(false);
    this.categoryModal.open();
  }

  private fillForm(cat: Category): void {
    this.editingId.set(cat.id);
    this.form = { name: cat.name, type: cat.type, color: cat.color, icon: cat.icon };
  }

  async save(): Promise<void> {
    if (this.viewing()) return;
    if (!this.form.name.trim()) {
      this.notification.warning('Informe o nome da categoria.');
      return;
    }
    try {
      const id = this.editingId();
      if (id) {
        await this.api.updateCategory(id, this.form);
        this.notification.success('Categoria atualizada!');
      } else {
        await this.api.createCategory(this.form);
        this.notification.success('Categoria criada!');
      }
      this.categoryModal.close();
      this.loadCategories();
    } catch (err: any) {
      this.notification.error(err?.error?.message || 'Erro ao salvar categoria');
    }
  }

  confirmDelete(cat: Category): void {
    this.dialog.confirm({
      title: 'Confirmar exclusão',
      message: `Deseja excluir a categoria "${cat.name}"?`,
      confirm: async () => {
        try {
          await this.api.deleteCategory(cat.id);
          this.notification.success('Categoria excluída.');
          this.loadCategories();
        } catch (err: any) {
          this.notification.error(err?.error?.message || 'Erro ao excluir categoria');
        }
      },
    });
  }
}
