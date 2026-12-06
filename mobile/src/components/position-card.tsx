import { StyleSheet, Text, View } from 'react-native';

import { TickerLogo } from '@/components/ticker-logo';
import { WeightBar } from '@/components/weight-bar';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { currentWeight, formatWeight, isOutOfRange } from '@/lib/portfolio';
import { formatPrice } from '@/lib/prices';
import type { Conviction, Position, Thesis } from '@/types';

const CONVICTION_LABEL: Record<Conviction, string> = {
  low: '낮음',
  medium: '보통',
  high: '높음',
};

type PositionCardProps = {
  position: Position;
  positions: Position[];
  thesis: Thesis | undefined;
  scaleMax: number;
};

export function PositionCard({ position, positions, thesis, scaleMax }: PositionCardProps) {
  const theme = useTheme();
  const weight = currentWeight(position, positions);
  const outOfRange = isOutOfRange(position, positions);
  const conviction = `확신 ${CONVICTION_LABEL[position.conviction]}`;
  const holding = [
    position.quantity !== null ? `${position.quantity.toLocaleString('en-US')}주` : null,
    position.currentPrice !== null ? formatPrice(position.currentPrice) : null,
  ]
    .filter((part) => part !== null)
    .join(' · ');

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: theme.backgroundElement, borderColor: theme.border },
      ]}>
      <View style={styles.line}>
        <TickerLogo ticker={position.ticker} size={36} />
        <View style={styles.names}>
          <Text style={[styles.ticker, { color: theme.text }]}>{position.ticker}</Text>
          <Text numberOfLines={1} style={[styles.caption, { color: theme.textSecondary }]}>
            {position.name}
          </Text>
        </View>
        {thesis && <View style={[styles.statusDot, { backgroundColor: theme[thesis.status] }]} />}
        <Text style={[styles.weight, { color: outOfRange ? theme.caution : theme.text }]}>
          {formatWeight(weight)}
        </Text>
      </View>

      {weight !== null && position.targetWeight !== null && position.tolerance !== null && (
        <WeightBar
          current={weight}
          target={position.targetWeight}
          tolerance={position.tolerance}
          scaleMax={scaleMax}
        />
      )}

      <View style={styles.line}>
        <Text style={[styles.caption, styles.grow, { color: theme.textSecondary }]}>
          {position.targetWeight !== null && position.tolerance !== null
            ? `목표 ${position.targetWeight}% ±${position.tolerance} · ${conviction}`
            : conviction}
        </Text>
        <Text style={[styles.caption, { color: theme.textTertiary }]}>{holding}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: Spacing.three,
    borderWidth: StyleSheet.hairlineWidth,
    padding: Spacing.three,
    gap: Spacing.two + Spacing.one,
  },
  line: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two + Spacing.one,
  },
  names: {
    flex: 1,
    gap: Spacing.half,
  },
  grow: {
    flex: 1,
  },
  ticker: {
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  caption: {
    fontSize: 13,
    fontVariant: ['tabular-nums'],
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  weight: {
    fontSize: 20,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
});
