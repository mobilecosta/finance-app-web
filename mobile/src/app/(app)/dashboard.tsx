import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { Card, Screen, money } from '@/components/screen';
import { getDashboard, type DashboardMetrics } from '@/lib/api';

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

  return (
    <Screen title="Dashboard" loading={loading} error={error}>
      {metrics ? (
        <View style={{ gap: 12 }}>
          <Card label="Saldo anterior" value={money(metrics.saldoAnterior || 0)} />
          <Card label="Saldo total" value={money(metrics.totalBalance)} />
          <Card label="Receitas" value={money(metrics.totalIncome)} />
          <Card label="Despesas" value={money(metrics.totalExpense)} />
          <Card label="Transações" value={String(metrics.transactionCount)} />
          <Text style={{ fontWeight: '700', color: '#0f172a' }}>Recentes</Text>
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
