import { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { DataGrid, PrimaryButton } from '@/components/grid';
import { Pagination } from '@/components/pagination';
import { ConfirmModal, RecordModal, type FormField } from '@/components/record-modal';
import { Card, Screen, money } from '@/components/screen';
import { theme } from '@/constants/theme';
import {
  createTransaction,
  deleteTransaction,
  listAccounts,
  listCategories,
  listTransactions,
  updateTransaction,
  type Account,
  type Category,
  type SaldoFinanceiro,
  type Transaction,
} from '@/lib/api';

const TYPE_OPTIONS = [
  { label: 'Despesa', value: 'expense' },
  { label: 'Receita', value: 'income' },
];

const STATUS_OPTIONS = [
  { label: 'Concluído', value: 'completed' },
  { label: 'Pendente', value: 'pending' },
  { label: 'Cancelado', value: 'cancelled' },
];

const STATUS_LABEL: Record<string, string> = {
  completed: 'Concluído',
  pending: 'Pendente',
  cancelled: 'Cancelado',
};

const MONTHS = [
  { label: 'Janeiro', value: '1' },
  { label: 'Fevereiro', value: '2' },
  { label: 'Março', value: '3' },
  { label: 'Abril', value: '4' },
  { label: 'Maio', value: '5' },
  { label: 'Junho', value: '6' },
  { label: 'Julho', value: '7' },
  { label: 'Agosto', value: '8' },
  { label: 'Setembro', value: '9' },
  { label: 'Outubro', value: '10' },
  { label: 'Novembro', value: '11' },
  { label: 'Dezembro', value: '12' },
];

function today() {
  return new Date().toISOString().slice(0, 10);
}

function formatDate(value: string) {
  const [year, month, day] = String(value || '').slice(0, 10).split('-');
  return day && month && year ? `${day}/${month}/${year}` : value || '-';
}

function parseAmount(value: string) {
  const trimmed = value.trim();
  if (trimmed.includes(',')) return Number(trimmed.replace(/\./g, '').replace(',', '.'));
  return Number(trimmed);
}

export default function TransactionsScreen() {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [page, setPage] = useState(1);
  const [items, setItems] = useState<Transaction[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [saldo, setSaldo] = useState<SaldoFinanceiro | null>(null);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<'create' | 'edit' | 'view' | null>(null);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState({
    type: 'expense',
    amount: '',
    description: '',
    date: today(),
    status: 'completed',
    categoryId: '',
    accountId: '',
  });
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<Transaction | null>(null);

  const load = useCallback(() => {
    setLoading(true);
    setError(null);
    Promise.all([
      listTransactions(page, year, month),
      listCategories(1, 100),
      listAccounts(1, 100),
    ])
      .then(([transactions, categoryPage, accountPage]) => {
        setItems(transactions.items || []);
        setSaldo(transactions.saldoFinanceiro || null);
        setTotal(transactions.total || 0);
        setTotalPages(transactions.totalPages || 1);
        setCategories(categoryPage.items || []);
        setAccounts(accountPage.items || []);
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Erro ao carregar transações'))
      .finally(() => setLoading(false));
  }, [page, year, month]);

  useEffect(() => {
    load();
  }, [load]);

  function openCreate() {
    setEditingId(null);
    setForm({
      type: 'expense',
      amount: '',
      description: '',
      date: today(),
      status: 'completed',
      categoryId: categories[0] ? String(categories[0].id) : '',
      accountId: accounts[0] ? String(accounts[0].id) : '',
    });
    setFormError(null);
    setMode('create');
  }

  function openRecord(id: number, nextMode: 'edit' | 'view') {
    const transaction = items.find((item) => item.id === id);
    if (!transaction) return;
    setEditingId(transaction.id);
    setForm({
      type: transaction.type,
      amount: String(transaction.amount ?? ''),
      description: transaction.description || '',
      date: String(transaction.date || '').slice(0, 10),
      status: transaction.status,
      categoryId: String(transaction.categoryId),
      accountId: String(transaction.accountId),
    });
    setFormError(null);
    setMode(nextMode);
  }

  async function save() {
    const amount = parseAmount(form.amount);
    if (!Number.isFinite(amount) || amount <= 0) {
      setFormError('Informe um valor válido.');
      return;
    }
    if (!form.categoryId || !form.accountId) {
      setFormError('Selecione a categoria e a conta.');
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(form.date)) {
      setFormError('Informe a data no formato AAAA-MM-DD.');
      return;
    }
    setSaving(true);
    setFormError(null);
    try {
      const payload = {
        type: form.type as Transaction['type'],
        amount,
        description: form.description,
        date: form.date,
        status: form.status,
        categoryId: Number(form.categoryId),
        accountId: Number(form.accountId),
      };
      if (editingId) await updateTransaction(editingId, payload);
      else await createTransaction(payload);
      setMode(null);
      load();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Erro ao salvar transação');
    } finally {
      setSaving(false);
    }
  }

  async function confirmDelete() {
    if (!pendingDelete) return;
    try {
      await deleteTransaction(pendingDelete.id);
      setPendingDelete(null);
      load();
    } catch (err) {
      setPendingDelete(null);
      setError(err instanceof Error ? err.message : 'Erro ao excluir transação');
    }
  }

  const fields: FormField[] = [
    { name: 'type', label: 'Tipo', value: form.type, options: TYPE_OPTIONS },
    { name: 'amount', label: 'Valor', value: form.amount },
    { name: 'description', label: 'Descrição', value: form.description },
    { name: 'date', label: 'Data (AAAA-MM-DD)', value: form.date },
    { name: 'status', label: 'Status', value: form.status, options: STATUS_OPTIONS },
    {
      name: 'categoryId',
      label: 'Categoria',
      value: form.categoryId,
      options: categories.map((category) => ({ label: category.name, value: String(category.id) })),
    },
    {
      name: 'accountId',
      label: 'Conta',
      value: form.accountId,
      options: accounts.map((account) => ({ label: account.name, value: String(account.id) })),
    },
  ];

  const years = Array.from({ length: 7 }, (_, index) => now.getFullYear() - 3 + index);

  return (
    <Screen
      title="Transações"
      loading={loading}
      error={error}
      action={<PrimaryButton label="Incluir" onPress={openCreate} />}
    >
      <View style={styles.filters}>
        <Text style={styles.filterLabel}>Ano</Text>
        <View style={styles.chips}>
          {years.map((option) => (
            <Pressable
              key={option}
              onPress={() => {
                setYear(option);
                setPage(1);
              }}
              style={[styles.chip, year === option && styles.chipSelected]}
            >
              <Text style={[styles.chipText, year === option && styles.chipTextSelected]}>{option}</Text>
            </Pressable>
          ))}
        </View>
        <Text style={styles.filterLabel}>Mês</Text>
        <View style={styles.chips}>
          {MONTHS.map((option) => (
            <Pressable
              key={option.value}
              onPress={() => {
                setMonth(Number(option.value));
                setPage(1);
              }}
              style={[styles.chip, month === Number(option.value) && styles.chipSelected]}
            >
              <Text style={[styles.chipText, month === Number(option.value) && styles.chipTextSelected]}>
                {option.label}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>
      {saldo ? (
        <View style={styles.widgets}>
          <Card label="Saldo anterior" value={money(saldo.saldoAnterior)} />
          <Card label="Entradas" value={money(saldo.totalEntradas)} />
          <Card label="Saídas" value={money(saldo.totalSaidas)} />
          <Card label="Saldo" value={money(saldo.saldo)} />
        </View>
      ) : null}
      <DataGrid
        columns={[
          { key: 'description', label: 'Descrição', width: 180 },
          { key: 'type', label: 'Tipo', width: 100 },
          { key: 'category', label: 'Categoria', width: 150 },
          { key: 'account', label: 'Conta', width: 150 },
          { key: 'date', label: 'Data', width: 110 },
          { key: 'status', label: 'Status', width: 110 },
          { key: 'amount', label: 'Valor', width: 120 },
        ]}
        rows={items.map((item) => ({
          id: item.id,
          cells: {
            description: item.description || '-',
            type: item.type === 'income' ? 'Receita' : 'Despesa',
            category: item.category?.name || categories.find((category) => category.id === item.categoryId)?.name || '-',
            account: item.account?.name || accounts.find((account) => account.id === item.accountId)?.name || '-',
            date: formatDate(item.date),
            status: STATUS_LABEL[item.status] || item.status,
            amount: money(Number(item.amount || 0)),
          },
        }))}
        emptyLabel="Nenhuma transação encontrada para o ano e mês selecionados."
        onView={(id) => openRecord(id, 'view')}
        onEdit={(id) => openRecord(id, 'edit')}
        onDelete={(id) => setPendingDelete(items.find((item) => item.id === id) || null)}
      />
      <Pagination page={page} totalPages={totalPages} total={total} onChange={setPage} />
      <RecordModal
        visible={mode !== null}
        title={mode === 'view' ? 'Visualizar transação' : mode === 'edit' ? 'Alterar transação' : 'Incluir transação'}
        fields={fields}
        readOnly={mode === 'view'}
        saving={saving}
        error={formError}
        onChange={(name, value) => setForm((current) => ({ ...current, [name]: value }))}
        onClose={() => setMode(null)}
        onSave={save}
      />
      <ConfirmModal
        visible={pendingDelete !== null}
        title="Excluir transação"
        message="Deseja excluir esta transação?"
        onCancel={() => setPendingDelete(null)}
        onConfirm={confirmDelete}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  filters: { gap: 8 },
  filterLabel: { color: theme.text, fontWeight: '700' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: {
    borderWidth: 1,
    borderColor: theme.border,
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    backgroundColor: theme.surface,
  },
  chipSelected: { backgroundColor: theme.brand, borderColor: theme.brand },
  chipText: { color: theme.text, fontSize: 12 },
  chipTextSelected: { color: '#fff', fontWeight: '700' },
  widgets: { gap: 10 },
});
