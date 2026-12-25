import { type ReactNode } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';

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
      {loading ? <ActivityIndicator color="#0f766e" /> : null}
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
  content: { padding: 16, gap: 12, backgroundColor: '#f8fafc', flexGrow: 1 },
  title: { fontSize: 24, fontWeight: '700', color: '#0f172a' },
  error: { color: '#b91c1c' },
  card: {
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 14,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    gap: 4,
  },
  cardLabel: { color: '#64748b', fontSize: 13 },
  cardValue: { color: '#0f172a', fontSize: 20, fontWeight: '700' },
});
