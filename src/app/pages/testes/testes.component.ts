import { Component, OnInit, ViewChild, inject, signal } from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import {
  PoButtonModule,
  PoLoadingModule,
  PoModalComponent,
  PoModalModule,
  PoNotificationService,
  PoPageAction,
  PoPageModule,
  PoTableAction,
  PoTableColumn,
  PoTableModule,
  PoWidgetModule,
} from '@po-ui/ng-components';
import { FinanceApiService } from '../../core/finance-api.service';

@Component({
  selector: 'app-testes',
  standalone: true,
  imports: [
    PoPageModule,
    PoWidgetModule,
    PoTableModule,
    PoButtonModule,
    PoModalModule,
    PoLoadingModule,
  ],
  template: `
    <po-page-default
      p-title="Testes"
      p-subtitle="Gerenciador de testes unitários e de integração"
      [p-actions]="pageActions"
    >
      @if (loading() || running()) {
        <po-loading-overlay [p-text]="running() ? 'Executando testes ACBr...' : 'Carregando relatórios...'"></po-loading-overlay>
      }

      <div class="po-row fp-mb-2">
        <div class="po-md-3">
          <po-widget p-title="Total">
            <div class="fp-kpi-value">{{ stats().total }}</div>
          </po-widget>
        </div>
        <div class="po-md-3">
          <po-widget p-title="Passou">
            <div class="fp-kpi-value fp-text-positive">{{ stats().passed }}</div>
          </po-widget>
        </div>
        <div class="po-md-3">
          <po-widget p-title="Falhou">
            <div class="fp-kpi-value fp-text-negative">{{ stats().failed }}</div>
          </po-widget>
        </div>
        <div class="po-md-3">
          <po-widget p-title="Taxa de Sucesso">
            <div class="fp-kpi-value">{{ stats().passRate }}%</div>
          </po-widget>
        </div>
      </div>

      <po-table
        [p-columns]="columns"
        [p-items]="items()"
        [p-actions]="tableActions"
        [p-striped]="true"
      ></po-table>

      <div class="fp-mt-2 fp-flex-between">
        <span class="po-font-text-small">Página {{ page() }}</span>
        <div class="fp-actions-row">
          <po-button p-label="Anterior" [p-disabled]="page() <= 1" (p-click)="changePage(page() - 1)"></po-button>
          <po-button p-label="Próximo" [p-disabled]="!hasNext()" (p-click)="changePage(page() + 1)"></po-button>
        </div>
      </div>

      <po-modal #reportModal [p-title]="reportTitle()" p-size="xl">
        @if (reportHtml()) {
          <iframe class="fp-html-frame" [srcdoc]="reportHtml()"></iframe>
        }
      </po-modal>
    </po-page-default>
  `,
})
export class TestesComponent implements OnInit {
  @ViewChild('reportModal') reportModal!: PoModalComponent;

  private readonly api = inject(FinanceApiService);
  private readonly notification = inject(PoNotificationService);
  private readonly sanitizer = inject(DomSanitizer);

  readonly loading = signal(true);
  readonly running = signal(false);
  readonly page = signal(1);
  readonly hasNext = signal(false);
  readonly items = signal<any[]>([]);
  readonly stats = signal({ total: 0, passed: 0, failed: 0, passRate: 0 });
  readonly reportTitle = signal('Relatório de Testes');
  readonly reportHtml = signal<SafeHtml | null>(null);

  readonly pageActions: PoPageAction[] = [
    { label: 'Executar Todos', icon: 'an an-play', action: () => this.runAll() },
  ];

  readonly columns: PoTableColumn[] = [
    { property: 'name', label: 'Execução' },
    { property: 'description', label: 'Detalhes' },
    {
      property: 'status',
      label: 'Status',
      type: 'label',
      labels: [
        { value: 'passed', color: 'color-11', label: 'Passou' },
        { value: 'failed', color: 'color-07', label: 'Falhou' },
        { value: 'pending', color: 'color-08', label: 'Pendente' },
      ],
    },
  ];

  readonly tableActions: PoTableAction[] = [
    { label: 'Ver Relatório', icon: 'an an-eye', action: (row: any) => this.viewReport(row.id) },
  ];

  ngOnInit(): void {
    this.fetchTests();
  }

  changePage(p: number): void {
    this.page.set(Math.max(1, p));
    this.fetchTests();
  }

  async fetchTests(): Promise<void> {
    this.loading.set(true);
    try {
      const data = await this.api.listTests(this.page(), 10);
      const rawItems: any[] = Array.isArray(data) ? data : data?.items ?? data?.data ?? [];
      this.hasNext.set(!Array.isArray(data) && data?.hasNext === true);
      const mapped = rawItems.map((t: any, i: number) => ({
        id: t.id ?? i,
        name: `Teste #${t.id} - ${t.date ?? new Date(t.createdAt).toLocaleDateString('pt-BR')}`,
        description: t.reportHtml
          ? `Relatório HTML disponível (${(t.reportHtml.length / 1024).toFixed(0)} KB)`
          : `Executado em ${t.date ?? new Date(t.createdAt).toLocaleDateString('pt-BR')}`,
        status: t.status ?? 'passed',
      }));
      this.items.set(mapped);
      const passed = mapped.filter((x) => x.status === 'passed').length;
      const failed = mapped.filter((x) => x.status === 'failed').length;
      this.stats.set({
        total: mapped.length,
        passed,
        failed,
        passRate: mapped.length ? Math.round((passed / mapped.length) * 100) : 0,
      });
    } catch {
      this.notification.error('Erro ao carregar testes.');
    } finally {
      this.loading.set(false);
    }
  }

  async runAll(): Promise<void> {
    this.running.set(true);
    try {
      const data = await this.api.runAcbrTests();
      if (data?.success) {
        const s = data.summary;
        this.notification.success(`ACBr: ${s.passed}/${s.total} testes passaram (${s.durationMs}ms)`);
        if (data.reportHtml) {
          this.reportTitle.set('Relatório ACBr Tests');
          this.reportHtml.set(this.sanitizer.bypassSecurityTrustHtml(data.reportHtml));
          this.reportModal.open();
        }
      } else {
        this.notification.error(data?.error || 'Erro ao executar testes ACBr');
      }
      await this.fetchTests();
    } catch (err: any) {
      this.notification.error(err?.error?.details || err?.message || 'Erro ao executar testes');
    } finally {
      this.running.set(false);
    }
  }

  async viewReport(id: number): Promise<void> {
    try {
      const res = await this.api.getTestReport(id);
      if (res?.reportHtml) {
        this.reportTitle.set(`Teste #${id}`);
        this.reportHtml.set(this.sanitizer.bypassSecurityTrustHtml(res.reportHtml));
        this.reportModal.open();
      } else {
        this.notification.warning('Relatório HTML não encontrado.');
      }
    } catch {
      this.notification.error('Erro ao carregar relatório.');
    }
  }
}
