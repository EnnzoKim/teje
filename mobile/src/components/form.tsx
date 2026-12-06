import { SymbolView } from 'expo-symbols';
import { Pressable, StyleSheet, Text, TextInput, type TextInputProps, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export function Field({ label, style, ...inputProps }: TextInputProps & { label: string }) {
  const theme = useTheme();

  return (
    <View style={styles.field}>
      <Text style={[styles.label, { color: theme.textSecondary }]}>{label}</Text>
      <TextInput
        placeholderTextColor={theme.textTertiary}
        style={[
          styles.input,
          {
            color: theme.text,
            backgroundColor: theme.backgroundElement,
            borderColor: theme.border,
          },
          inputProps.multiline && styles.multiline,
          style,
        ]}
        {...inputProps}
      />
    </View>
  );
}

type Option<T> = { value: T; label: string };

export function Segmented<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: Option<T>[];
  value: T;
  onChange: (value: T) => void;
}) {
  const theme = useTheme();

  return (
    <View style={styles.field}>
      <Text style={[styles.label, { color: theme.textSecondary }]}>{label}</Text>
      <View style={[styles.segment, { backgroundColor: theme.backgroundElement }]}>
        {options.map((option) => {
          const active = option.value === value;
          return (
            <Pressable
              key={option.value}
              onPress={() => onChange(option.value)}
              style={[styles.segmentItem, active && { backgroundColor: theme.primary }]}>
              <Text
                style={[
                  styles.segmentLabel,
                  { color: active ? theme.background : theme.textSecondary },
                ]}>
                {option.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export function Choices<T extends string>({
  label,
  options,
  selected,
  onToggle,
  ai,
}: {
  label: string;
  options: Option<T>[];
  selected: T[];
  onToggle: (value: T) => void;
  ai?: boolean;
}) {
  const theme = useTheme();

  return (
    <View style={styles.choiceField}>
      <View style={styles.labelRow}>
        <Text style={[styles.label, { color: theme.textSecondary }]}>{label}</Text>
        {ai && (
          <SymbolView
            name={{ ios: 'sparkles', android: 'auto_awesome', web: 'auto_awesome' }}
            size={12}
            tintColor={theme.textTertiary}
          />
        )}
      </View>
      <View style={styles.choices}>
        {options.map((option) => {
          const active = selected.includes(option.value);
          return (
            <Pressable
              key={option.value}
              onPress={() => onToggle(option.value)}
              style={[
                styles.choice,
                {
                  backgroundColor: active ? theme.primary : theme.backgroundElement,
                  borderColor: active ? theme.primary : theme.border,
                },
              ]}>
              <Text
                numberOfLines={2}
                style={[styles.choiceLabel, { color: active ? theme.background : theme.text }]}>
                {option.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export function PrimaryButton({
  label,
  disabled,
  onPress,
}: {
  label: string;
  disabled: boolean;
  onPress: () => void;
}) {
  const theme = useTheme();

  return (
    <Pressable
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: disabled ? theme.backgroundSelected : theme.primary },
        pressed && styles.pressed,
      ]}>
      <Text
        style={[styles.buttonLabel, { color: disabled ? theme.textTertiary : theme.background }]}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  field: {
    flex: 1,
    gap: Spacing.two - Spacing.half,
  },
  choiceField: {
    gap: Spacing.two - Spacing.half,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    paddingHorizontal: Spacing.half,
  },
  input: {
    fontSize: 17,
    paddingHorizontal: Spacing.three - Spacing.half,
    paddingVertical: Spacing.two + Spacing.one,
    borderRadius: Spacing.two + Spacing.one,
    borderWidth: StyleSheet.hairlineWidth,
  },
  multiline: {
    minHeight: 88,
    textAlignVertical: 'top',
  },
  segment: {
    flexDirection: 'row',
    padding: Spacing.half + 1,
    borderRadius: Spacing.two + Spacing.one,
  },
  segmentItem: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: Spacing.two + Spacing.half,
    borderRadius: Spacing.two + Spacing.half,
  },
  segmentLabel: {
    fontSize: 15,
    fontWeight: '600',
  },
  choices: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  choice: {
    maxWidth: '100%',
    paddingHorizontal: Spacing.three - Spacing.half,
    paddingVertical: Spacing.two,
    borderRadius: Spacing.two + Spacing.one,
    borderWidth: StyleSheet.hairlineWidth,
  },
  choiceLabel: {
    fontSize: 14,
    fontWeight: '600',
  },
  button: {
    alignItems: 'center',
    paddingVertical: Spacing.three - Spacing.half,
    borderRadius: Spacing.two + Spacing.one,
  },
  buttonLabel: {
    fontSize: 16,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.6,
  },
});
