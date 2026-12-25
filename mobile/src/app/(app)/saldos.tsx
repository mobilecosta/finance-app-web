import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { Pagination } from '@/components/pagination';
import { Card, Screen, money } from '@/components/screen';
import { listSaldos, type SaldoFinanceiro } from '@/lib/api';

const MONTHS = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

export default function SaldosScreen() {
  const [page, setPage] = useState(1);
  const [items, setItems] = useState<SaldoFinanceiro[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    listSaldos(page)
      .then((response) => {
        setItems(response.items || []);
        setTotal(response.total || 0);
        setTotalPages(response.totalPages || 1);
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Erro ao carregar saldos'))
      .finally(() => setLoading(false));
  }, [page]);

  return (
    <Screen title="Saldos financeiros" loading={loading} error={error}>
      <View style={{ gap: 10 }}>
        {items.length === 0 ? <Card label="Saldos" value="Nenhum saldo financeiro encontrado." /> : null}
        {items.map((item) => (
          <Card
            key={`${item.ano}-${item.mes}`}
            label={`${MONTHS[item.mes - 1] || item.mes}/${item.ano} · anterior ${money(item.saldoAnterior)}`}
            value={money(item.saldo)}
          />
        ))}
      </View>
      <Pagination page={page} totalPages={totalPages} total={total} onChange={setPage} />
    </Screen>
  );
}
