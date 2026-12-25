import { type ReactNode } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import { theme } from '@/constants/theme';

export function Screen({
  title,
  loading,
  error,
  children,
}: {
  title: string;
  loading?: boolean;
  error?: string | null;
  children: ReactNode;
}) {
  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Text style={styles.title}>{title}</Text>
      {loading ? <ActivityIndicator color={theme.brand} /> : null}
      {error ? <Text style={styles.error}>{error}</Text> : null}
      {!loading ? children : null}
    </ScrollView>
  );
}

export function Card({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.card}>
      <Text style={styles.cardLabel}>{label}</Text>
      <Text style={styles.cardValue}>{value}</Text>
    </View>
  );
}

export function money(value: number) {
  return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 12, backgroundColor: theme.background, flexGrow: 1 },
  title: { fontSize: 24, fontWeight: '700', color: theme.text },
  error: { color: theme.negative },
  card: {
    backgroundColor: theme.surface,
    borderRadius: 8,
    padding: 14,
    borderWidth: 1,
    borderColor: theme.border,
    gap: 4,
  },
  cardLabel: { color: theme.muted, fontSize: 13 },
  cardValue: { color: theme.text, fontSize: 20, fontWeight: '700' },
});
