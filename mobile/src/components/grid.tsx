import { Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { theme } from '@/constants/theme';

export type GridColumn = {
  key: string;
  label: string;
  width?: number;
};

export type GridRow = {
  id: number;
  cells: Record<string, string>;
};

type Props = {
  columns: GridColumn[];
  rows: GridRow[];
  emptyLabel: string;
  onView: (id: number) => void;
  onEdit?: (id: number) => void;
  onDelete?: (id: number) => void;
};

export function DataGrid({ columns, rows, emptyLabel, onView, onEdit, onDelete }: Props) {
  const { width } = useWindowDimensions();
  const compact = width < 900;
  const actionCount = 1 + (onEdit ? 1 : 0) + (onDelete ? 1 : 0);
  const actionsWidth = actionCount === 1 ? 120 : 280;
  const tableWidth = columns.reduce((sum, column) => sum + (column.width || 140), actionsWidth);

  if (rows.length === 0) {
    return (
      <View style={styles.empty}>
        <Text style={styles.emptyText}>{emptyLabel}</Text>
      </View>
    );
  }

  if (compact) {
    return (
      <View style={styles.table}>
        {rows.map((row, index) => (
          <View key={row.id} style={[styles.compactRow, index % 2 === 1 && styles.striped]}>
            {columns.map((column) => (
              <View key={column.key} style={styles.compactField}>
                <Text style={styles.compactLabel}>{column.label}</Text>
                <Text style={styles.compactValue}>{row.cells[column.key] || '-'}</Text>
              </View>
            ))}
            <View style={styles.actions}>
              <ActionButton label="Visualizar" onPress={() => onView(row.id)} />
              {onEdit ? <ActionButton label="Alterar" onPress={() => onEdit(row.id)} /> : null}
              {onDelete ? <ActionButton label="Excluir" danger onPress={() => onDelete(row.id)} /> : null}
            </View>
          </View>
        ))}
      </View>
    );
  }

  return (
    <ScrollView horizontal contentContainerStyle={styles.scroll}>
      <View style={[styles.table, { width: tableWidth }]}>
        <View style={[styles.row, styles.header]}>
          {columns.map((column) => (
            <Text key={column.key} style={[styles.cell, styles.headerCell, { width: column.width || 140 }]}>
              {column.label}
            </Text>
          ))}
          <Text style={[styles.cell, styles.headerCell, { width: actionsWidth }]}>Ações</Text>
        </View>
        {rows.map((row, index) => (
          <View key={row.id} style={[styles.row, index % 2 === 1 && styles.striped]}>
            {columns.map((column) => (
              <Text key={column.key} style={[styles.cell, { width: column.width || 140 }]}>
                {row.cells[column.key] || '-'}
              </Text>
            ))}
            <View style={[styles.cell, { width: actionsWidth }, styles.actions]}>
              <ActionButton label="Visualizar" onPress={() => onView(row.id)} />
              {onEdit ? <ActionButton label="Alterar" onPress={() => onEdit(row.id)} /> : null}
              {onDelete ? <ActionButton label="Excluir" danger onPress={() => onDelete(row.id)} /> : null}
            </View>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

export function PrimaryButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={styles.primary}>
      <Text style={styles.primaryText}>{label}</Text>
    </Pressable>
  );
}

function ActionButton({ label, onPress, danger }: { label: string; onPress: () => void; danger?: boolean }) {
  return (
    <Pressable onPress={onPress} style={[styles.action, danger && styles.danger]}>
      <Text style={[styles.actionText, danger && styles.dangerText]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  scroll: { minWidth: '100%' },
  table: {
    minWidth: '100%',
    backgroundColor: theme.surface,
    borderWidth: 1,
    borderColor: theme.border,
    borderRadius: 8,
    overflow: 'hidden',
  },
  row: { flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: theme.border },
  header: { backgroundColor: '#f3f6fb' },
  striped: { backgroundColor: '#f9f9fa' },
  cell: { paddingHorizontal: 10, paddingVertical: 10, color: theme.text, fontSize: 13, flexShrink: 0 },
  compactRow: { padding: 12, gap: 8, borderBottomWidth: 1, borderBottomColor: theme.border },
  compactField: { gap: 2 },
  compactLabel: { color: theme.brand, fontWeight: '700', fontSize: 12 },
  compactValue: { color: theme.text, fontSize: 14 },
  headerCell: { color: theme.brand, fontWeight: '700' },
  actions: { flexDirection: 'row', gap: 6, flexWrap: 'wrap' },
  action: {
    borderWidth: 1,
    borderColor: theme.brand,
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 6,
  },
  actionText: { color: theme.brand, fontWeight: '700', fontSize: 12 },
  danger: { borderColor: theme.negative },
  dangerText: { color: theme.negative },
  primary: {
    backgroundColor: theme.brand,
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  primaryText: { color: '#fff', fontWeight: '700' },
  empty: {
    padding: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: theme.border,
    backgroundColor: theme.surface,
  },
  emptyText: { color: theme.muted },
});
