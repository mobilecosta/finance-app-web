import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { Pagination } from '@/components/pagination';
import { Card, Screen, money } from '@/components/screen';
import { listTransactions, type SaldoFinanceiro, type Transaction } from '@/lib/api';

export default function TransactionsScreen() {
  const now = new Date();
  const [page, setPage] = useState(1);
  const [items, setItems] = useState<Transaction[]>([]);
  const [saldo, setSaldo] = useState<SaldoFinanceiro | null>(null);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    listTransactions(page, now.getFullYear(), now.getMonth() + 1)
      .then((response) => {
        setItems(response.items || []);
        setSaldo(response.saldoFinanceiro || null);
        setTotal(response.total || 0);
        setTotalPages(response.totalPages || 1);
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Erro ao carregar transações'))
      .finally(() => setLoading(false));
  }, [page]);

  return (
    <Screen title="Transações" loading={loading} error={error}>
      {saldo ? (
        <View style={{ gap: 10 }}>
          <Card label="Saldo anterior" value={money(saldo.saldoAnterior)} />
          <Card label="Saldo" value={money(saldo.saldo)} />
        </View>
      ) : null}
      <View style={{ gap: 10 }}>
        {items.length === 0 ? <Card label="Transações" value="Nenhuma transação neste mês." /> : null}
        {items.map((item) => (
          <Card
            key={item.id}
            label={`${item.description || 'Sem descrição'} · ${item.date}`}
            value={`${item.type === 'income' ? '+' : '-'} ${money(Number(item.amount))}`}
          />
        ))}
      </View>
      <Pagination page={page} totalPages={totalPages} total={total} onChange={setPage} />
    </Screen>
  );
}
