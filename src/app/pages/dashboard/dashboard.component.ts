import { Component, OnInit, inject, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  PoButtonGroupItem,
  PoButtonGroupModule,
  PoChartModule,
  PoChartOptions,
  PoChartSerie,
  PoChartType,
  PoFieldModule,
  PoLoadingModule,
  PoPageModule,
  PoSelectOption,
  PoTableColumn,
  PoTableModule,
  PoWidgetModule,
} from '@po-ui/ng-components';
import { DashboardMetrics, FinanceApiService } from '../../core/finance-api.service';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [
    CurrencyPipe,
    FormsModule,
    PoPageModule,
    PoWidgetModule,
    PoButtonGroupModule,
    PoFieldModule,
    PoChartModule,
    PoTableModule,
    PoLoadingModule,
  ],
  template: `
    <po-page-default p-title="Dashboard" p-subtitle="Visão geral de suas finanças">
      <div class="fp-dashboard-filters fp-mb-2">
        <div class="fp-dashboard-filter">
          <po-select
            name="selectedYear"
            p-label="Ano"
            [p-options]="yearOptions"
            [ngModel]="selectedYear"
            (p-change)="onYearChange($event)"
          ></po-select>
        </div>
        <div class="fp-dashboard-filter">
          <po-select
            name="selectedMonth"
            p-label="Mês"
            [p-options]="monthOptions"
            [p-disabled]="period() === 'year'"
            [ngModel]="selectedMonth"
            (p-change)="onMonthChange($event)"
          ></po-select>
        </div>
        <div class="fp-dashboard-period">
          <po-button-group [p-buttons]="periodButtons"></po-button-group>
        </div>
      </div>

      @if (loading()) {
        <po-loading-overlay p-text="Carregando métricas..."></po-loading-overlay>
      }

      @if (error()) {
        <div class="fp-mb-2" style="padding:1rem;border-radius:4px;background:#fef2f2;color:#b91c1c;border:1px solid #fecaca;">
          {{ error() }}
        </div>
      }

      @if (metrics(); as m) {
        <div class="fp-kpi-grid fp-mb-2">
          <po-widget p-title="Saldo anterior">
            <div class="fp-kpi-value">{{ (m.saldoAnterior || 0) | currency:'BRL':'symbol':'1.2-2' }}</div>
          </po-widget>
          <po-widget p-title="Saldo">
            <div class="fp-kpi-value">{{ m.totalBalance | currency:'BRL':'symbol':'1.2-2' }}</div>
          </po-widget>
          <po-widget p-title="Receita">
            <div class="fp-kpi-value fp-text-positive">{{ m.totalIncome | currency:'BRL':'symbol':'1.2-2' }}</div>
          </po-widget>
          <po-widget p-title="Despesas">
            <div class="fp-kpi-value fp-text-negative">{{ m.totalExpense | currency:'BRL':'symbol':'1.2-2' }}</div>
          </po-widget>
          <po-widget p-title="Transações">
            <div class="fp-kpi-value">{{ m.transactionCount }}</div>
          </po-widget>
        </div>

        <div class="fp-chart-grid fp-mb-2">
          <div class="fp-chart-card">
            <po-chart
              p-title="Receita vs Despesas"
              [p-type]="barChartType"
              [p-categories]="monthlyCategories()"
              [p-series]="monthlySeries()"
              [p-options]="monthlyChartOptions()"
              [p-height]="monthlyChartHeight()"
            ></po-chart>
            <div class="fp-chart-values">
              @for (row of monthlyValueRows(); track row.label) {
                <div class="fp-chart-value-row">
                  <span>{{ row.label }}</span>
                  <span class="fp-text-positive">Receita {{ row.income | currency:'BRL':'symbol':'1.2-2' }}</span>
                  <span class="fp-text-negative">Despesas {{ row.expense | currency:'BRL':'symbol':'1.2-2' }}</span>
                </div>
              }
            </div>
          </div>
          <div class="fp-chart-card">
            <po-chart
              p-title="Distribuição por Categoria"
              [p-type]="categoryChartType()"
              [p-categories]="categoryChartCategories()"
              [p-series]="categorySeries()"
              [p-options]="categoryChartOptions()"
              [p-height]="categoryChartHeight()"
            ></po-chart>
            @if (categoryItems().length > 0) {
              <div class="fp-category-list fp-mt-2">
                @for (item of categoryItems(); track item.category) {
                  <div class="fp-category-row">
                    <span class="fp-color-swatch" [style.background]="item.color"></span>
                    <span class="fp-category-name" [title]="item.category">{{ item.category }}</span>
                    <span class="fp-category-pct">{{ item.percentage }}%</span>
                    <span class="fp-category-amount">{{ item.amount | currency:'BRL':'symbol':'1.2-2' }}</span>
                  </div>
                }
              </div>
            } @else {
              <p class="fp-chart-empty">Nenhuma categoria neste período.</p>
            }
          </div>
        </div>

        <po-widget p-title="Transações Recentes">
          <po-table
            [p-columns]="recentColumns"
            [p-items]="recentItems()"
            [p-striped]="true"
          ></po-table>
        </po-widget>
      }
    </po-page-default>
  `,
})
export class DashboardComponent implements OnInit {
  private readonly api = inject(FinanceApiService);

  readonly metrics = signal<DashboardMetrics | null>(null);
  readonly loading = signal(true);
  readonly error = signal('');
  readonly period = signal<'month' | 'quarter' | 'year'>('month');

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

  readonly monthlyValueRows = signal<Array<{ label: string; income: number; expense: number }>>([]);
  readonly monthlyCategories = signal<string[]>([]);
  readonly monthlySeries = signal<PoChartSerie[]>([]);
  readonly monthlyChartWide = signal(false);
  readonly monthlyChartHeight = signal(300);
  readonly monthlyChartOptions = signal<PoChartOptions>({
    legend: true,
    axis: { minRange: 0 },
  });
  readonly categorySeries = signal<PoChartSerie[]>([]);
  readonly categoryChartCategories = signal<string[]>([]);
  readonly categoryChartType = signal<PoChartType>(PoChartType.Donut);
  readonly categoryChartHeight = signal(300);
  readonly categoryChartOptions = signal<PoChartOptions>({ legend: true, legendType: 'scroll' });
  readonly categoryItems = signal<Array<{ category: string; amount: number; percentage: number; color: string }>>([]);
  readonly recentItems = signal<any[]>([]);

  readonly barChartType = PoChartType.Column;

  private readonly categoryColors = [
    '#2563eb',
    '#0f766e',
    '#d97706',
    '#7c3aed',
    '#dc2626',
    '#0891b2',
    '#65a30d',
    '#db2777',
    '#64748b',
  ];
  private readonly maxChartCategories = 8;
  private readonly monthShortLabels = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

  readonly recentColumns: PoTableColumn[] = [
    { property: 'description', label: 'Descrição' },
    { property: 'typeLabel', label: 'Tipo' },
    { property: 'dateFormatted', label: 'Data' },
    { property: 'amount', label: 'Valor', type: 'currency', format: 'BRL' },
  ];

  readonly periodButtons: PoButtonGroupItem[] = [
    { label: 'Mês', selected: true, action: () => this.selectPeriod('month') },
    { label: 'Trimestre', action: () => this.selectPeriod('quarter') },
    { label: 'Ano', action: () => this.selectPeriod('year') },
  ];

  ngOnInit(): void {
    this.loadMetrics();
  }

  selectPeriod(p: 'month' | 'quarter' | 'year'): void {
    this.period.set(p);
    this.loadMetrics();
  }

  onYearChange(year: string): void {
    this.selectedYear = year;
    this.loadMetrics();
  }

  onMonthChange(month: string): void {
    this.selectedMonth = month;
    this.loadMetrics();
  }

  private formatMonthLabel(month: string): string {
    const monthNumber = Number(String(month || '').slice(5, 7));
    return this.monthShortLabels[monthNumber - 1] || month;
  }

  private buildMonthlyRows(
    monthlyData: Array<{ month: string; income: number; expense: number }>
  ): Array<{ month: string; income: number; expense: number }> {
    const byMonth = new Map(
      (monthlyData || []).map((item) => [String(item.month || '').slice(0, 7), item])
    );

    if (this.period() === 'month') {
      const month = `${this.selectedYear}-${this.selectedMonth}`;
      const current = byMonth.get(month);
      return [{
        month,
        income: Number(current?.income || 0),
        expense: Number(current?.expense || 0),
      }];
    }

    if (this.period() === 'year') {
      return Array.from({ length: 12 }, (_, index) => {
        const month = `${this.selectedYear}-${String(index + 1).padStart(2, '0')}`;
        const current = byMonth.get(month);
        return {
          month,
          income: Number(current?.income || 0),
          expense: Number(current?.expense || 0),
        };
      });
    }

    if (this.period() === 'quarter') {
      const monthNumber = Number(this.selectedMonth);
      const quarterStart = Math.floor((monthNumber - 1) / 3) * 3 + 1;
      return [quarterStart, quarterStart + 1, quarterStart + 2].map((monthIndex) => {
        const month = `${this.selectedYear}-${String(monthIndex).padStart(2, '0')}`;
        const current = byMonth.get(month);
        return {
          month,
          income: Number(current?.income || 0),
          expense: Number(current?.expense || 0),
        };
      });
    }

    return [...(monthlyData || [])].sort((a, b) => String(a.month).localeCompare(String(b.month)));
  }

  private applyMonthlyChart(
    monthlyData: Array<{ month: string; income: number; expense: number }>
  ): void {
    const rows = this.buildMonthlyRows(monthlyData);
    const wide = rows.length >= 8;
    this.monthlyChartWide.set(wide);
    this.monthlyValueRows.set(
      rows.map((row) => ({
        label: this.formatMonthLabel(row.month),
        income: row.income,
        expense: row.expense,
      }))
    );
    this.monthlyCategories.set(rows.map((row) => this.formatMonthLabel(row.month)));
    this.monthlySeries.set([
      { label: 'Receita', data: rows.map((row) => row.income), color: '#0f766e' },
      { label: 'Despesas', data: rows.map((row) => row.expense), color: '#b91c1c' },
    ]);
    this.monthlyChartHeight.set(wide ? 360 : 300);
    this.monthlyChartOptions.set({
      legend: true,
      axis: {
        minRange: 0,
        rotateLegend: wide ? -40 : 0,
        paddingBottom: wide ? 72 : 48,
      },
    });
  }

  private applyCategoryChart(
    distribution: Array<{ category: string; amount: number; percentage: number }>
  ): void {
    const sorted = [...distribution].sort((a, b) => b.amount - a.amount);
    this.categoryItems.set(
      sorted.map((item, index) => ({
        ...item,
        color: this.categoryColors[index % this.categoryColors.length],
      }))
    );

    const useBarChart = sorted.length > this.maxChartCategories;
    const chartRows = useBarChart
      ? this.groupCategoryChartRows(sorted)
      : sorted;

    if (useBarChart) {
      this.categoryChartType.set(PoChartType.Bar);
      this.categoryChartCategories.set(chartRows.map((row) => row.category));
      this.categorySeries.set([
        {
          label: 'Valor',
          data: chartRows.map((row) => row.amount),
          color: '#2563eb',
        },
      ]);
      this.categoryChartHeight.set(Math.max(300, chartRows.length * 36 + 80));
      this.categoryChartOptions.set({
        legend: false,
        axis: { minRange: 0 },
      });
      return;
    }

    this.categoryChartType.set(PoChartType.Donut);
    this.categoryChartCategories.set([]);
    this.categorySeries.set(
      chartRows.map((row, index) => ({
        label: `${row.category} (${row.percentage}%)`,
        data: row.amount,
        color: this.categoryColors[index % this.categoryColors.length],
      }))
    );
    this.categoryChartHeight.set(300);
    this.categoryChartOptions.set({ legend: true, legendType: 'scroll' });
  }

  private groupCategoryChartRows(
    sorted: Array<{ category: string; amount: number; percentage: number }>
  ): Array<{ category: string; amount: number; percentage: number }> {
    const top = sorted.slice(0, this.maxChartCategories);
    const rest = sorted.slice(this.maxChartCategories);
    if (rest.length === 0) {
      return top;
    }
    const othersAmount = rest.reduce((sum, item) => sum + item.amount, 0);
    const othersPercentage = rest.reduce((sum, item) => sum + item.percentage, 0);
    return [
      ...top,
      {
        category: `Outros (${rest.length})`,
        amount: othersAmount,
        percentage: othersPercentage,
      },
    ];
  }

  async loadMetrics(): Promise<void> {
    this.loading.set(true);
    this.error.set('');
    try {
      const data = await this.api.getDashboardMetrics(
        this.period(),
        Number(this.selectedYear),
        Number(this.selectedMonth)
      );
      this.metrics.set(data);
      this.applyMonthlyChart(data.monthlyData || []);
      this.applyCategoryChart(data.categoryDistribution || []);
      this.recentItems.set(
        (data.recentTransactions || []).map((tx) => ({
          ...tx,
          description: tx.description || 'Sem descrição',
          typeLabel: tx.type === 'income' ? 'Receita' : 'Despesa',
          dateFormatted: tx.date ? new Date(tx.date).toLocaleDateString('pt-BR') : '-',
        }))
      );
    } catch (err: any) {
      this.error.set(err?.error?.message || err?.error?.error || 'Erro ao carregar métricas');
    } finally {
      this.loading.set(false);
    }
  }
}
