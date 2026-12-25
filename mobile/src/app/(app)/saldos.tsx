import { useCallback, useEffect, useState } from 'react';
import { DataGrid } from '@/components/grid';
import { Pagination } from '@/components/pagination';
import { RecordModal, type FormField } from '@/components/record-modal';
import { Screen, money } from '@/components/screen';
import { listSaldos, type SaldoFinanceiro } from '@/lib/api';

const MONTHS = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
];

function saldoId(item: SaldoFinanceiro) {
  return item.id ?? item.ano * 100 + item.mes;
}

function monthLabel(mes: number) {
  return MONTHS[mes - 1] || String(mes);
}

export default function SaldosScreen() {
  const [page, setPage] = useState(1);
  const [items, setItems] = useState<SaldoFinanceiro[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [viewing, setViewing] = useState<SaldoFinanceiro | null>(null);

  const load = useCallback(() => {
    setLoading(true);
    setError(null);
    listSaldos(page)
      .then((response) => {
        setItems(response.items || []);
        setTotal(response.total || 0);
        setTotalPages(response.totalPages || 1);
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Erro ao carregar saldos'))
      .finally(() => setLoading(false));
  }, [page]);

  useEffect(() => {
    load();
  }, [load]);

  function openView(id: number) {
    const listed = items.find((item) => saldoId(item) === id);
    if (!listed) {
      setError('Saldo financeiro não encontrado.');
      return;
    }
    setError(null);
    setViewing(listed);
  }

  const fields: FormField[] = viewing
    ? [
        { name: 'ano', label: 'Ano', value: String(viewing.ano) },
        { name: 'mes', label: 'Mês', value: monthLabel(viewing.mes) },
        { name: 'totalEntradas', label: 'Entradas', value: money(Number(viewing.totalEntradas || 0)) },
        { name: 'totalSaidas', label: 'Saídas', value: money(Number(viewing.totalSaidas || 0)) },
        { name: 'saldoAnterior', label: 'Saldo anterior', value: money(Number(viewing.saldoAnterior || 0)) },
        { name: 'saldo', label: 'Saldo', value: money(Number(viewing.saldo || 0)) },
      ]
    : [];

  return (
    <Screen title="Saldos financeiros" loading={loading} error={error}>
      <DataGrid
        columns={[
          { key: 'ano', label: 'Ano', width: 90 },
          { key: 'mes', label: 'Mês', width: 130 },
          { key: 'totalEntradas', label: 'Entradas', width: 130 },
          { key: 'totalSaidas', label: 'Saídas', width: 130 },
          { key: 'saldoAnterior', label: 'Saldo anterior', width: 140 },
          { key: 'saldo', label: 'Saldo', width: 130 },
        ]}
        rows={items.map((item) => ({
          id: saldoId(item),
          cells: {
            ano: String(item.ano),
            mes: monthLabel(item.mes),
            totalEntradas: money(Number(item.totalEntradas || 0)),
            totalSaidas: money(Number(item.totalSaidas || 0)),
            saldoAnterior: money(Number(item.saldoAnterior || 0)),
            saldo: money(Number(item.saldo || 0)),
          },
        }))}
        emptyLabel="Nenhum saldo financeiro encontrado."
        onView={openView}
      />
      <Pagination page={page} totalPages={totalPages} total={total} onChange={setPage} />
      <RecordModal
        visible={viewing !== null}
        title="Visualizar saldo financeiro"
        fields={fields}
        readOnly
        onChange={() => undefined}
        onClose={() => setViewing(null)}
      />
    </Screen>
  );
}
