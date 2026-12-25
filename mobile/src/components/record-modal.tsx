import { Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Combobox } from '@/components/combobox';
import { theme } from '@/constants/theme';

export type FormField = {
  name: string;
  label: string;
  value: string;
  options?: { label: string; value: string }[];
  combo?: boolean;
};

type Props = {
  visible: boolean;
  title: string;
  fields: FormField[];
  readOnly?: boolean;
  saving?: boolean;
  error?: string | null;
  onChange: (name: string, value: string) => void;
  onClose: () => void;
  onSave?: () => void;
};

export function RecordModal({
  visible,
  title,
  fields,
  readOnly,
  saving,
  error,
  onChange,
  onClose,
  onSave,
}: Props) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.dialog}>
          <Text style={styles.title}>{title}</Text>
          <ScrollView contentContainerStyle={styles.body}>
            {fields.map((field) => (
              <View key={field.name} style={styles.field}>
                <Text style={styles.label}>{field.label}</Text>
                {field.combo && field.options ? (
                  <Combobox
                    label=""
                    value={field.value}
                    options={field.options}
                    disabled={readOnly}
                    placeholder={`Selecione ${field.label.toLowerCase()}`}
                    onChange={(value) => onChange(field.name, value)}
                  />
                ) : field.options ? (
                  <View style={styles.options}>
                    {field.options.map((option) => {
                      const selected = option.value === field.value;
                      return (
                        <Pressable
                          key={option.value}
                          disabled={readOnly}
                          onPress={() => onChange(field.name, option.value)}
                          style={[styles.option, selected && styles.optionSelected]}
                        >
                          <Text style={[styles.optionText, selected && styles.optionTextSelected]}>{option.label}</Text>
                        </Pressable>
                      );
                    })}
                  </View>
                ) : (
                  <TextInput
                    value={field.value}
                    editable={!readOnly}
                    onChangeText={(value) => onChange(field.name, value)}
                    style={[styles.input, readOnly && styles.inputReadonly]}
                  />
                )}
              </View>
            ))}
            {error ? <Text style={styles.error}>{error}</Text> : null}
          </ScrollView>
          <View style={styles.footer}>
            <Pressable onPress={onClose} style={styles.secondary}>
              <Text style={styles.secondaryText}>{readOnly ? 'Fechar' : 'Cancelar'}</Text>
            </Pressable>
            {!readOnly ? (
              <Pressable onPress={onSave} disabled={saving} style={styles.primary}>
                <Text style={styles.primaryText}>{saving ? 'Salvando...' : 'Salvar'}</Text>
              </Pressable>
            ) : null}
          </View>
        </View>
      </View>
    </Modal>
  );
}

export function ConfirmModal({
  visible,
  title,
  message,
  onCancel,
  onConfirm,
}: {
  visible: boolean;
  title: string;
  message: string;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <View style={styles.overlay}>
        <View style={styles.dialog}>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.message}>{message}</Text>
          <View style={styles.footer}>
            <Pressable onPress={onCancel} style={styles.secondary}>
              <Text style={styles.secondaryText}>Cancelar</Text>
            </Pressable>
            <Pressable onPress={onConfirm} style={styles.danger}>
              <Text style={styles.primaryText}>Excluir</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(29, 29, 48, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
  dialog: {
    width: '100%',
    maxWidth: 520,
    maxHeight: '90%',
    backgroundColor: theme.surface,
    borderRadius: 8,
    padding: 16,
    gap: 12,
  },
  title: { fontSize: 20, fontWeight: '700', color: theme.brand },
  body: { gap: 12, paddingBottom: 8 },
  field: { gap: 6 },
  label: { color: theme.text, fontWeight: '700' },
  input: {
    borderWidth: 1,
    borderColor: theme.border,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: theme.text,
    backgroundColor: theme.background,
  },
  inputReadonly: { color: theme.muted },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  option: {
    borderWidth: 1,
    borderColor: theme.border,
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  optionSelected: { backgroundColor: theme.brand, borderColor: theme.brand },
  optionText: { color: theme.text },
  optionTextSelected: { color: '#fff', fontWeight: '700' },
  error: { color: theme.negative },
  message: { color: theme.text },
  footer: { flexDirection: 'row', justifyContent: 'flex-end', gap: 8 },
  secondary: {
    borderWidth: 1,
    borderColor: theme.brand,
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  secondaryText: { color: theme.brand, fontWeight: '700' },
  primary: { backgroundColor: theme.brand, borderRadius: 8, paddingHorizontal: 14, paddingVertical: 10 },
  danger: { backgroundColor: theme.negative, borderRadius: 8, paddingHorizontal: 14, paddingVertical: 10 },
  primaryText: { color: '#fff', fontWeight: '700' },
});
