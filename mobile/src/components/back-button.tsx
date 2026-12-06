import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';
import { SymbolView } from 'expo-symbols';
import { Pressable, StyleSheet } from 'react-native';

import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

const SIZE = 44;

export function BackButton({ onPress }: { onPress: () => void }) {
  const theme = useTheme();
  const hasGlass = isLiquidGlassAvailable();

  return (
    <Pressable onPress={onPress} hitSlop={Spacing.two} accessibilityLabel="뒤로">
      <GlassView
        isInteractive
        style={[styles.glass, !hasGlass && { backgroundColor: theme.backgroundElement }]}>
        <SymbolView
          name={{ ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' }}
          size={20}
          weight="medium"
          tintColor={theme.text}
        />
      </GlassView>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  glass: {
    width: SIZE,
    height: SIZE,
    borderRadius: SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
