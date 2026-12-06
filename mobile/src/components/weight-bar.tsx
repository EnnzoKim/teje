import { StyleSheet, View } from 'react-native';

import { useTheme } from '@/hooks/use-theme';

type WeightBarProps = {
  current: number;
  target: number;
  tolerance: number;
  scaleMax: number;
};

function toPercent(value: number, scaleMax: number): `${number}%` {
  const clamped = Math.min(Math.max(value, 0), scaleMax);
  return `${(clamped / scaleMax) * 100}%`;
}

export function WeightBar({ current, target, tolerance, scaleMax }: WeightBarProps) {
  const theme = useTheme();
  const lower = Math.max(target - tolerance, 0);
  const upper = Math.min(target + tolerance, scaleMax);
  const outOfRange = Math.abs(current - target) > tolerance;

  return (
    <View style={styles.container}>
      <View style={[styles.track, { backgroundColor: theme.backgroundSelected }]} />
      <View
        style={[
          styles.range,
          {
            left: toPercent(lower, scaleMax),
            width: toPercent(upper - lower, scaleMax),
            backgroundColor: theme.border,
          },
        ]}
      />
      <View
        style={[
          styles.fill,
          {
            width: toPercent(current, scaleMax),
            backgroundColor: outOfRange ? theme.caution : theme.primary,
          },
        ]}
      />
      <View
        style={[styles.target, { left: toPercent(target, scaleMax), backgroundColor: theme.text }]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    height: 14,
    justifyContent: 'center',
  },
  track: {
    height: 4,
    borderRadius: 2,
  },
  range: {
    position: 'absolute',
    height: 10,
    borderRadius: 3,
  },
  fill: {
    position: 'absolute',
    left: 0,
    height: 4,
    borderRadius: 2,
  },
  target: {
    position: 'absolute',
    width: 2,
    height: 14,
    marginLeft: -1,
    borderRadius: 1,
  },
});
