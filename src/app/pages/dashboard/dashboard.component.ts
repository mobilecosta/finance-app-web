import { Component, OnInit, inject, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  PoButtonGroupItem,
  PoButtonGroupModule,
  PoChartModule,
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
            [p-disabled]="period() === 'year'"
            [ngModel]="selectedMonth"
            (p-change)="onMonthChange($event)"
          ></po-select>
        </div>
        <div class="po-md-7 po-sm-12" style="padding-bottom:0.5rem;">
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
        <div class="po-row fp-mb-2">
          <div class="po-md-3 po-sm-6">
            <po-widget p-title="Saldo Total">
              <div class="fp-kpi-value">{{ m.totalBalance | currency:'BRL':'symbol':'1.2-2' }}</div>
            </po-widget>
          </div>
          <div class="po-md-3 po-sm-6">
            <po-widget p-title="Receitas">
              <div class="fp-kpi-value fp-text-positive">{{ m.totalIncome | currency:'BRL':'symbol':'1.2-2' }}</div>
            </po-widget>
          </div>
          <div class="po-md-3 po-sm-6">
            <po-widget p-title="Despesas">
              <div class="fp-kpi-value fp-text-negative">{{ m.totalExpense | currency:'BRL':'symbol':'1.2-2' }}</div>
            </po-widget>
          </div>
          <div class="po-md-3 po-sm-6">
            <po-widget p-title="Transações">
              <div class="fp-kpi-value">{{ m.transactionCount }}</div>
            </po-widget>
          </div>
        </div>

        <div class="po-row fp-mb-2">
          <div class="po-md-6">
            <po-chart
              p-title="Receitas vs Despesas"
              [p-type]="barChartType"
              [p-categories]="monthlyCategories()"
              [p-series]="monthlySeries()"
              [p-height]="300"
            ></po-chart>
          </div>
          <div class="po-md-6">
            <po-chart
              p-title="Distribuição por Categoria"
              [p-type]="donutChartType"
              [p-series]="categorySeries()"
              [p-height]="300"
            ></po-chart>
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

  readonly monthlyCategories = signal<string[]>([]);
  readonly monthlySeries = signal<PoChartSerie[]>([]);
  readonly categorySeries = signal<PoChartSerie[]>([]);
  readonly recentItems = signal<any[]>([]);

  readonly barChartType = PoChartType.Column;
  readonly donutChartType = PoChartType.Donut;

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
      this.monthlyCategories.set((data.monthlyData || []).map((d) => d.month));
      this.monthlySeries.set([
        { label: 'Receitas', data: (data.monthlyData || []).map((d) => d.income) },
        { label: 'Despesas', data: (data.monthlyData || []).map((d) => d.expense) },
      ]);
      this.categorySeries.set(
        (data.categoryDistribution || []).map((c) => ({
          label: `${c.category} (${c.percentage}%)`,
          data: c.amount,
        }))
      );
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
