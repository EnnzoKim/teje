import { StyleSheet, Text, View } from 'react-native';

import type { Position } from '@/api/positions';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

const CONVICTION_LABEL: Record<Position['conviction'], string> = {
  low: '낮음',
  medium: '보통',
  high: '높음',
};

export function PositionCard({ position }: { position: Position }) {
  const theme = useTheme();

  return (
    <View
      style={[styles.card, { backgroundColor: theme.backgroundElement, borderColor: theme.border }]}>
      <View style={styles.line}>
        <Text style={[styles.ticker, { color: theme.text }]}>{position.ticker}</Text>
        <Text style={[styles.weight, { color: theme.text }]}>{position.current_weight}%</Text>
      </View>
      <Text style={[styles.caption, { color: theme.textSecondary }]}>
        목표 {position.target_weight}% ±{position.tolerance} · 확신{' '}
        {CONVICTION_LABEL[position.conviction]}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: Spacing.three,
    borderWidth: StyleSheet.hairlineWidth,
    padding: Spacing.three,
    gap: Spacing.two,
  },
  line: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  ticker: {
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  weight: {
    fontSize: 20,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  caption: {
    fontSize: 13,
    fontVariant: ['tabular-nums'],
  },
});
