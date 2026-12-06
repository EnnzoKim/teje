import { Pressable, StyleSheet, Text } from 'react-native';

import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { usePortfolioStore } from '@/store/portfolio';

export function DevDataToggle() {
  const theme = useTheme();
  const hasPositions = usePortfolioStore((state) => state.positions.length > 0);
  const loadSampleData = usePortfolioStore((state) => state.loadSampleData);
  const clearAll = usePortfolioStore((state) => state.clearAll);

  return (
    <Pressable
      onPress={hasPositions ? clearAll : loadSampleData}
      style={({ pressed }) => [styles.button, pressed && styles.pressed]}>
      <Text style={[styles.label, { color: theme.textTertiary }]}>
        {hasPositions ? '개발용 · 비우기' : '개발용 · 예시 채우기'}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    alignSelf: 'center',
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.three,
  },
  pressed: {
    opacity: 0.5,
  },
  label: {
    fontSize: 12,
    fontWeight: '500',
  },
});
