import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Card, Screen, money } from '@/components/screen';
import { theme } from '@/constants/theme';
import { getDashboard, type DashboardMetrics } from '@/lib/api';

const MONTHS = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

export default function DashboardScreen() {
  const now = new Date();
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getDashboard(now.getFullYear(), now.getMonth() + 1)
      .then(setMetrics)
      .catch((err) => setError(err instanceof Error ? err.message : 'Erro ao carregar o dashboard'))
      .finally(() => setLoading(false));
  }, []);

  const monthly = metrics?.monthlyData || [];
  const categories = metrics?.categoryDistribution || [];
  const maxMonthly = Math.max(1, ...monthly.flatMap((item) => [Number(item.income || 0), Number(item.expense || 0)]));

  return (
    <Screen title="Dashboard" loading={loading} error={error}>
      {metrics ? (
        <View style={{ gap: 12 }}>
          <View style={styles.kpis}>
            <View style={styles.kpi}>
              <Card label="Saldo anterior" value={money(metrics.saldoAnterior || 0)} />
            </View>
            <View style={styles.kpi}>
              <Card label="Saldo" value={money(metrics.totalBalance)} />
            </View>
            <View style={styles.kpi}>
              <Card label="Receita" value={money(metrics.totalIncome)} />
            </View>
            <View style={styles.kpi}>
              <Card label="Despesas" value={money(metrics.totalExpense)} />
            </View>
            <View style={styles.kpi}>
              <Card label="Transações" value={String(metrics.transactionCount)} />
            </View>
          </View>

          <View style={styles.panel}>
            <Text style={styles.panelTitle}>Receita vs Despesas</Text>
            {monthly.length === 0 ? <Text style={styles.empty}>Sem movimento neste período.</Text> : null}
            {monthly.map((item) => {
              const monthNumber = Number(String(item.month || '').slice(5, 7));
              return (
                <View key={item.month} style={styles.monthRow}>
                  <Text style={styles.monthLabel}>{MONTHS[monthNumber - 1] || item.month}</Text>
                  <View style={styles.bars}>
                    <Bar value={Number(item.income || 0)} max={maxMonthly} color={theme.positive} label="Receita" />
                    <Bar value={Number(item.expense || 0)} max={maxMonthly} color={theme.negative} label="Despesas" />
                  </View>
                </View>
              );
            })}
          </View>

          <View style={styles.panel}>
            <Text style={styles.panelTitle}>Distribuição por categoria</Text>
            {categories.length === 0 ? <Text style={styles.empty}>Nenhuma categoria neste período.</Text> : null}
            {categories.map((item) => (
              <View key={item.category} style={styles.categoryRow}>
                <View style={styles.categoryHead}>
                  <Text style={styles.categoryName}>{item.category}</Text>
                  <Text style={styles.categoryValue}>
                    {item.percentage}% · {money(Number(item.amount || 0))}
                  </Text>
                </View>
                <View style={styles.track}>
                  <View style={[styles.fill, { width: `${Math.max(0, Math.min(100, item.percentage))}%` }]} />
                </View>
              </View>
            ))}
          </View>

          <Text style={styles.panelTitle}>Recentes</Text>
          {(metrics.recentTransactions || []).map((item) => (
            <Card
              key={item.id}
              label={`${item.description || 'Sem descrição'} · ${item.date}`}
              value={money(Number(item.amount))}
            />
          ))}
        </View>
      ) : null}
    </Screen>
  );
}

function Bar({ value, max, color, label }: { value: number; max: number; color: string; label: string }) {
  const width = `${Math.max(value > 0 ? 8 : 0, Math.round((value / max) * 100))}%`;
  return (
    <View style={styles.barLine}>
      <Text style={styles.barLabel}>{label}</Text>
      <View style={styles.track}>
        <View style={[styles.fill, { width, backgroundColor: color }]} />
      </View>
      <Text style={styles.barValue}>{money(value)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  kpis: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  kpi: { flexGrow: 1, flexBasis: 150, minWidth: 150 },
  panel: {
    backgroundColor: theme.surface,
    borderWidth: 1,
    borderColor: theme.border,
    borderRadius: 8,
    padding: 12,
    gap: 10,
  },
  panelTitle: { color: theme.text, fontWeight: '700', fontSize: 16 },
  empty: { color: theme.muted },
  monthRow: { gap: 6 },
  monthLabel: { color: theme.brand, fontWeight: '700' },
  bars: { gap: 6 },
  barLine: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  barLabel: { width: 72, color: theme.muted, fontSize: 12 },
  barValue: { width: 96, textAlign: 'right', color: theme.text, fontSize: 12 },
  track: { flex: 1, height: 10, borderRadius: 999, backgroundColor: theme.border, overflow: 'hidden' },
  fill: { height: 10, borderRadius: 999, backgroundColor: theme.brand },
  categoryRow: { gap: 4 },
  categoryHead: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  categoryName: { color: theme.text, flex: 1 },
  categoryValue: { color: theme.muted, fontSize: 12 },
});
