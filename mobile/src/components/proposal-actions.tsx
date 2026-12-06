import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type ProposalActionsProps = {
  acceptLabel: string;
  onAccept: () => void;
  onDismiss: () => void;
};

export function ProposalActions({ acceptLabel, onAccept, onDismiss }: ProposalActionsProps) {
  const theme = useTheme();

  return (
    <View style={styles.actions}>
      <Pressable
        onPress={onAccept}
        style={({ pressed }) => [
          styles.action,
          { backgroundColor: theme.primary },
          pressed && styles.pressed,
        ]}>
        <Text style={[styles.label, { color: theme.background }]}>{acceptLabel}</Text>
      </Pressable>
      <Pressable
        onPress={onDismiss}
        style={({ pressed }) => [
          styles.action,
          { backgroundColor: theme.backgroundSelected },
          pressed && styles.pressed,
        ]}>
        <Text style={[styles.label, { color: theme.textSecondary }]}>무시</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  actions: {
    flexDirection: 'row',
    gap: Spacing.two,
    marginTop: Spacing.two,
  },
  action: {
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderRadius: Spacing.two + Spacing.half,
  },
  label: {
    fontSize: 14,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.6,
  },
});
