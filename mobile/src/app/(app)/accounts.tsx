import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { Pagination } from '@/components/pagination';
import { Card, Screen, money } from '@/components/screen';
import { listAccounts, type Account } from '@/lib/api';

export default function AccountsScreen() {
  const [page, setPage] = useState(1);
  const [items, setItems] = useState<Account[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    listAccounts(page)
      .then((response) => {
        setItems(response.items || []);
        setTotal(response.total || 0);
        setTotalPages(response.totalPages || 1);
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Erro ao carregar contas'))
      .finally(() => setLoading(false));
  }, [page]);

  return (
    <Screen title="Contas" loading={loading} error={error}>
      <View style={{ gap: 10 }}>
        {items.length === 0 ? <Card label="Contas" value="Nenhuma conta encontrada." /> : null}
        {items.map((item) => (
          <Card key={item.id} label={item.name} value={money(Number(item.balance || 0))} />
        ))}
      </View>
      <Pagination page={page} totalPages={totalPages} total={total} onChange={setPage} />
    </Screen>
  );
}
