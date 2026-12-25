import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Card, Screen, money } from '@/components/screen';
import { getMigrationTabs, previewSheet } from '@/lib/api';

export default function MigracoesScreen() {
  const [tabs, setTabs] = useState<string[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getMigrationTabs()
      .then((response) => {
        const nextTabs = (response.tabsText || '')
          .split(/\r?\n/)
          .map((tab) => tab.trim())
          .filter(Boolean);
        setTabs(nextTabs);
        setSelected(nextTabs[0] || null);
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Erro ao carregar as abas'))
      .finally(() => setLoading(false));
  }, []);

  async function loadPreview(tab: string) {
    setSelected(tab);
    setLoading(true);
    setError(null);
    try {
      const response = await previewSheet(tab);
      setPreview(
        `${response.validRows} linhas válidas · receitas ${money(response.totalIncome)} · despesas ${money(response.totalExpense)}`
      );
    } catch (err) {
      setPreview(null);
      setError(err instanceof Error ? err.message : 'Erro ao ler a planilha');
    } finally {
      setLoading(false);
    }
  }

  return (
    <Screen title="Migrações" loading={loading} error={error}>
      <View style={{ gap: 8 }}>
        {tabs.length === 0 ? <Card label="Abas" value="Nenhuma aba configurada." /> : null}
        {tabs.map((tab) => (
          <Pressable key={tab} onPress={() => loadPreview(tab)}>
            <Card label={tab} value={selected === tab ? 'Selecionada' : 'Ver prévia'} />
          </Pressable>
        ))}
      </View>
      {preview ? <Text style={{ color: '#1d1d30' }}>{preview}</Text> : null}
    </Screen>
  );
}
