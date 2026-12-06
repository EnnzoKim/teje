import { SymbolView } from 'expo-symbols';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type SectionProps = {
  title: string;
  count?: number;
  ai?: boolean;
  onAdd?: () => void;
  children: ReactNode;
};

export function Section({ title, count, ai, onAdd, children }: SectionProps) {
  const theme = useTheme();

  return (
    <View style={styles.section}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: theme.text }]}>{title}</Text>
        {ai && (
          <SymbolView
            name={{ ios: 'sparkles', android: 'auto_awesome', web: 'auto_awesome' }}
            size={16}
            weight="semibold"
            tintColor={theme.textTertiary}
          />
        )}
        {count !== undefined && count > 0 && (
          <Text style={[styles.count, { color: theme.caution }]}>{count}</Text>
        )}
        {onAdd && (
          <Pressable
            onPress={onAdd}
            hitSlop={Spacing.two}
            accessibilityLabel={`${title} 추가`}
            style={[styles.add, { backgroundColor: theme.backgroundElement }]}>
            <SymbolView
              name={{ ios: 'plus', android: 'add', web: 'add' }}
              size={13}
              weight="semibold"
              tintColor={theme.text}
            />
          </Pressable>
        )}
      </View>
      <View
        style={[
          styles.card,
          { backgroundColor: theme.backgroundElement, borderColor: theme.border },
        ]}>
        {children}
      </View>
    </View>
  );
}

export function SectionRow({ isFirst, children }: { isFirst: boolean; children: ReactNode }) {
  const theme = useTheme();

  return (
    <View
      style={[
        styles.row,
        !isFirst && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: theme.border },
      ]}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: Spacing.two + Spacing.half,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: Spacing.two - Spacing.half,
    paddingHorizontal: Spacing.one,
  },
  add: {
    marginLeft: 'auto',
    alignSelf: 'center',
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  count: {
    fontSize: 17,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  card: {
    borderRadius: Spacing.three,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: Spacing.three,
  },
  row: {
    paddingVertical: Spacing.three - Spacing.half,
    gap: Spacing.one,
  },
});
