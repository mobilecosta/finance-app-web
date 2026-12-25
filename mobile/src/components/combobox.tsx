import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { theme } from '@/constants/theme';

type Option = { label: string; value: string };

export function Combobox({
  label,
  value,
  options,
  disabled,
  placeholder,
  onChange,
}: {
  label: string;
  value: string;
  options: Option[];
  disabled?: boolean;
  placeholder?: string;
  onChange: (value: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const selected = options.find((option) => option.value === value);

  return (
    <View style={styles.wrap}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <Pressable
        disabled={disabled}
        onPress={() => setOpen((current) => !current)}
        style={[styles.field, disabled && styles.fieldDisabled]}
      >
        <Text style={[styles.value, !selected && styles.placeholder]}>{selected?.label || placeholder || value}</Text>
        <Text style={styles.caret}>{open ? '▴' : '▾'}</Text>
      </Pressable>
      {open && !disabled ? (
        <View style={styles.menu}>
          {options.map((option) => (
            <Pressable
              key={option.value}
              onPress={() => {
                onChange(option.value);
                setOpen(false);
              }}
              style={[styles.option, option.value === value && styles.optionSelected]}
            >
              <Text style={[styles.optionText, option.value === value && styles.optionTextSelected]}>{option.label}</Text>
            </Pressable>
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { minWidth: 140, gap: 4, zIndex: 2 },
  label: { color: theme.muted, fontSize: 12, fontWeight: '700' },
  field: {
    minHeight: 40,
    borderWidth: 1,
    borderColor: theme.border,
    borderRadius: 8,
    backgroundColor: theme.surface,
    paddingHorizontal: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  fieldDisabled: { backgroundColor: theme.background },
  value: { color: theme.text, fontWeight: '700', flex: 1 },
  placeholder: { color: theme.muted, fontWeight: '400' },
  caret: { color: theme.brand, fontSize: 12 },
  menu: {
    borderWidth: 1,
    borderColor: theme.border,
    borderRadius: 8,
    backgroundColor: theme.surface,
    overflow: 'hidden',
  },
  option: { paddingHorizontal: 10, paddingVertical: 8 },
  optionSelected: { backgroundColor: theme.brand },
  optionText: { color: theme.text },
  optionTextSelected: { color: '#fff', fontWeight: '700' },
});
