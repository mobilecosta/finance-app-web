import { Pressable, StyleSheet, Text, View } from 'react-native';
import { theme } from '@/constants/theme';

type Props = {
  page: number;
  totalPages: number;
  total: number;
  onChange: (page: number) => void;
};

export function Pagination({ page, totalPages, total, onChange }: Props) {
  const pages = Array.from({ length: Math.max(1, totalPages) }, (_, index) => index + 1);

  return (
    <View style={styles.wrap}>
      <Text style={styles.caption}>
        Página {page} de {totalPages}
        {total > 0 ? ` — ${total} registros` : ''}
      </Text>
      <View style={styles.row}>
        <PagerButton label="Primeira" disabled={page <= 1} onPress={() => onChange(1)} />
        <PagerButton label="Anterior" disabled={page <= 1} onPress={() => onChange(page - 1)} />
        <View style={styles.pages}>
          {pages.map((item) => (
            <Pressable
              key={item}
              onPress={() => onChange(item)}
              style={[styles.pageChip, item === page && styles.pageChipActive]}
            >
              <Text style={[styles.pageChipText, item === page && styles.pageChipTextActive]}>{item}</Text>
            </Pressable>
          ))}
        </View>
        <PagerButton label="Próximo" disabled={page >= totalPages} onPress={() => onChange(page + 1)} />
        <PagerButton label="Última" disabled={page >= totalPages} onPress={() => onChange(totalPages)} />
      </View>
    </View>
  );
}

function PagerButton({ label, disabled, onPress }: { label: string; disabled: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} disabled={disabled} style={[styles.button, disabled && styles.buttonDisabled]}>
      <Text style={styles.buttonText}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 8, marginTop: 12 },
  caption: { color: theme.muted, fontSize: 13 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' },
  pages: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  pageChip: {
    minWidth: 32,
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: theme.border,
    alignItems: 'center',
  },
  pageChipActive: { backgroundColor: theme.brand, borderColor: theme.brand },
  pageChipText: { color: theme.text },
  pageChipTextActive: { color: '#fff' },
  button: {
    backgroundColor: theme.brand,
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  buttonDisabled: { opacity: 0.4 },
  buttonText: { color: '#fff', fontWeight: '600' },
});
