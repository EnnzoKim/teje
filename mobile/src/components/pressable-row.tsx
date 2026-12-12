import { useTheme } from '@coinbase/cds-mobile/hooks/useTheme';
import type { ReactNode } from 'react';
import { Pressable, type PressableProps } from 'react-native';
import Animated, {
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

type PressableRowProps = Pick<PressableProps, 'accessibilityLabel' | 'accessibilityHint'> & {
  onPress: () => void;
  children: ReactNode;
};

export function PressableRow({ onPress, children, ...accessibility }: PressableRowProps) {
  const theme = useTheme();
  const pressed = useSharedValue(0);
  const inset = theme.space[1.5];
  const feedback = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(
      pressed.get(),
      [0, 1],
      [theme.color.bg, theme.color.bgSecondary],
    ),
    transform: [{ scale: 1 - 0.02 * pressed.get() }],
  }));

  return (
    <Pressable
      {...accessibility}
      accessibilityRole="button"
      onPress={onPress}
      onPressIn={() => pressed.set(withTiming(1, { duration: 120 }))}
      onPressOut={() => pressed.set(withTiming(0, { duration: 240 }))}>
      <Animated.View
        style={[
          {
            marginHorizontal: -inset,
            paddingHorizontal: inset,
            borderRadius: theme.borderRadius[300],
          },
          feedback,
        ]}>
        {children}
      </Animated.View>
    </Pressable>
  );
}
