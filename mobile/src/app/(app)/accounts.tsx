import { useCallback, useEffect, useState } from 'react';
import { DataGrid, PrimaryButton } from '@/components/grid';
import { Pagination } from '@/components/pagination';
import { ConfirmModal, RecordModal, type FormField } from '@/components/record-modal';
import { Screen, money } from '@/components/screen';
import {
  createAccount,
  deleteAccount,
  getAccount,
  listAccounts,
  updateAccount,
  type Account,
} from '@/lib/api';

const TYPE_OPTIONS = [
  { label: 'Corrente', value: 'checking' },
  { label: 'Poupança', value: 'savings' },
  { label: 'Crédito', value: 'credit' },
  { label: 'Investimento', value: 'investment' },
];

const TYPE_LABEL: Record<string, string> = {
  checking: 'Corrente',
  savings: 'Poupança',
  credit: 'Crédito',
  investment: 'Investimento',
};

const EMPTY_FORM = { name: '', type: 'checking', balance: '0', color: '#3b82f6' };

export default function AccountsScreen() {
  const [page, setPage] = useState(1);
  const [items, setItems] = useState<Account[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<'create' | 'edit' | 'view' | null>(null);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<Account | null>(null);

  const load = useCallback(() => {
    setLoading(true);
    setError(null);
    listAccounts(page)
      .then((response) => {
        setItems(response.items || []);
        setTotal(response.total || 0);
        setTotalPages(response.totalPages || 1);
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Erro ao carregar contas'))
      .finally(() => setLoading(false));
  }, [page]);

  useEffect(() => {
    load();
  }, [load]);

  function openCreate() {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFormError(null);
    setMode('create');
  }

  async function openRecord(id: number, nextMode: 'edit' | 'view') {
    setFormError(null);
    try {
      const account = await getAccount(id);
      setEditingId(account.id);
      setForm({
        name: account.name,
        type: account.type,
        balance: String(account.balance ?? 0),
        color: account.color || '#3b82f6',
      });
      setMode(nextMode);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao abrir a conta');
    }
  }

  async function save() {
    if (!form.name.trim()) {
      setFormError('Informe o nome da conta.');
      return;
    }
    const balance = Number(String(form.balance).replace(',', '.'));
    if (!Number.isFinite(balance)) {
      setFormError('Informe um saldo válido.');
      return;
    }
    setSaving(true);
    setFormError(null);
    try {
      const payload = { name: form.name.trim(), type: form.type, balance, color: form.color };
      if (editingId) await updateAccount(editingId, payload);
      else await createAccount(payload);
      setMode(null);
      load();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Erro ao salvar conta');
    } finally {
      setSaving(false);
    }
  }

  async function confirmDelete() {
    if (!pendingDelete) return;
    try {
      await deleteAccount(pendingDelete.id);
      setPendingDelete(null);
      load();
    } catch (err) {
      setPendingDelete(null);
      setError(err instanceof Error ? err.message : 'Erro ao excluir conta');
    }
  }

  const fields: FormField[] = [
    { name: 'name', label: 'Nome', value: form.name },
    { name: 'type', label: 'Tipo', value: form.type, options: TYPE_OPTIONS },
    { name: 'balance', label: 'Saldo', value: form.balance },
    { name: 'color', label: 'Cor (hex)', value: form.color },
  ];

  return (
    <Screen
      title="Contas"
      loading={loading}
      error={error}
      action={<PrimaryButton label="Incluir" onPress={openCreate} />}
    >
      <DataGrid
        columns={[
          { key: 'name', label: 'Nome', width: 180 },
          { key: 'type', label: 'Tipo', width: 120 },
          { key: 'balance', label: 'Saldo', width: 130 },
          { key: 'status', label: 'Status', width: 100 },
          { key: 'createdAt', label: 'Criada em', width: 120 },
        ]}
        rows={items.map((item) => ({
          id: item.id,
          cells: {
            name: item.name,
            type: TYPE_LABEL[item.type] || item.type,
            balance: money(Number(item.balance || 0)),
            status: item.isActive === false ? 'Inativa' : 'Ativa',
            createdAt: item.createdAt ? new Date(item.createdAt).toLocaleDateString('pt-BR') : '-',
          },
        }))}
        emptyLabel="Nenhuma conta encontrada."
        onView={(id) => openRecord(id, 'view')}
        onEdit={(id) => openRecord(id, 'edit')}
        onDelete={(id) => setPendingDelete(items.find((item) => item.id === id) || null)}
      />
      <Pagination page={page} totalPages={totalPages} total={total} onChange={setPage} />
      <RecordModal
        visible={mode !== null}
        title={mode === 'view' ? 'Visualizar conta' : mode === 'edit' ? 'Alterar conta' : 'Incluir conta'}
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
        title="Excluir conta"
        message={`Deseja excluir a conta "${pendingDelete?.name || ''}"?`}
        onCancel={() => setPendingDelete(null)}
        onConfirm={confirmDelete}
      />
    </Screen>
  );
}
