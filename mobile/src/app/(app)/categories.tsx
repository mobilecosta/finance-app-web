import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { Pagination } from '@/components/pagination';
import { Card, Screen } from '@/components/screen';
import { listCategories, type Category } from '@/lib/api';

const TYPE_LABEL: Record<string, string> = {
  income: 'Receita',
  expense: 'Despesa',
  both: 'Ambos',
};

export default function CategoriesScreen() {
  const [page, setPage] = useState(1);
  const [items, setItems] = useState<Category[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    listCategories(page)
      .then((response) => {
        setItems(response.items || []);
        setTotal(response.total || 0);
        setTotalPages(response.totalPages || 1);
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Erro ao carregar categorias'))
      .finally(() => setLoading(false));
  }, [page]);

  return (
    <Screen title="Categorias" loading={loading} error={error}>
      <View style={{ gap: 10 }}>
        {items.length === 0 ? <Card label="Categorias" value="Nenhuma categoria encontrada." /> : null}
        {items.map((item) => (
          <Card key={item.id} label={item.name} value={TYPE_LABEL[item.type] || item.type} />
        ))}
      </View>
      <Pagination page={page} totalPages={totalPages} total={total} onChange={setPage} />
    </Screen>
  );
}
