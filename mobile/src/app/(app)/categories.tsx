import { useCallback, useEffect, useState } from 'react';
import { DataGrid, PrimaryButton } from '@/components/grid';
import { Pagination } from '@/components/pagination';
import { ConfirmModal, RecordModal, type FormField } from '@/components/record-modal';
import { Screen } from '@/components/screen';
import {
  createCategory,
  deleteCategory,
  getCategory,
  listCategories,
  updateCategory,
  type Category,
} from '@/lib/api';

const TYPE_OPTIONS = [
  { label: 'Despesa', value: 'expense' },
  { label: 'Receita', value: 'income' },
  { label: 'Ambos', value: 'both' },
];

const TYPE_LABEL: Record<string, string> = {
  income: 'Receita',
  expense: 'Despesa',
  both: 'Ambos',
};

const EMPTY_FORM = { name: '', type: 'expense', color: '#3b82f6' };

export default function CategoriesScreen() {
  const [page, setPage] = useState(1);
  const [items, setItems] = useState<Category[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<'create' | 'edit' | 'view' | null>(null);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<Category | null>(null);

  const load = useCallback(() => {
    setLoading(true);
    setError(null);
    listCategories(page)
      .then((response) => {
        setItems(response.items || []);
        setTotal(response.total || 0);
        setTotalPages(response.totalPages || 1);
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Erro ao carregar categorias'))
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
      const category = await getCategory(id);
      setEditingId(category.id);
      setForm({
        name: category.name,
        type: category.type,
        color: category.color || '#3b82f6',
      });
      setMode(nextMode);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao abrir a categoria');
    }
  }

  async function save() {
    if (!form.name.trim()) {
      setFormError('Informe o nome da categoria.');
      return;
    }
    setSaving(true);
    setFormError(null);
    try {
      const payload = { name: form.name.trim(), type: form.type, color: form.color };
      if (editingId) await updateCategory(editingId, payload);
      else await createCategory(payload);
      setMode(null);
      load();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Erro ao salvar categoria');
    } finally {
      setSaving(false);
    }
  }

  async function confirmDelete() {
    if (!pendingDelete) return;
    try {
      await deleteCategory(pendingDelete.id);
      setPendingDelete(null);
      load();
    } catch (err) {
      setPendingDelete(null);
      setError(err instanceof Error ? err.message : 'Erro ao excluir categoria');
    }
  }

  const fields: FormField[] = [
    { name: 'name', label: 'Nome', value: form.name },
    { name: 'type', label: 'Tipo', value: form.type, options: TYPE_OPTIONS },
    { name: 'color', label: 'Cor (hex)', value: form.color },
  ];

  return (
    <Screen
      title="Categorias"
      loading={loading}
      error={error}
      action={<PrimaryButton label="Incluir" onPress={openCreate} />}
    >
      <DataGrid
        columns={[
          { key: 'name', label: 'Nome', width: 200 },
          { key: 'type', label: 'Tipo', width: 120 },
          { key: 'color', label: 'Cor', width: 120 },
          { key: 'status', label: 'Status', width: 100 },
        ]}
        rows={items.map((item) => ({
          id: item.id,
          cells: {
            name: item.name,
            type: TYPE_LABEL[item.type] || item.type,
            color: item.color || '-',
            status: item.isActive === false ? 'Inativa' : 'Ativa',
          },
        }))}
        emptyLabel="Nenhuma categoria encontrada."
        onView={(id) => openRecord(id, 'view')}
        onEdit={(id) => openRecord(id, 'edit')}
        onDelete={(id) => setPendingDelete(items.find((item) => item.id === id) || null)}
      />
      <Pagination page={page} totalPages={totalPages} total={total} onChange={setPage} />
      <RecordModal
        visible={mode !== null}
        title={mode === 'view' ? 'Visualizar categoria' : mode === 'edit' ? 'Alterar categoria' : 'Incluir categoria'}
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
        title="Excluir categoria"
        message={`Deseja excluir a categoria "${pendingDelete?.name || ''}"?`}
        onCancel={() => setPendingDelete(null)}
        onConfirm={confirmDelete}
      />
    </Screen>
  );
}
