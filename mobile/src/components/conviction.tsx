import { useTheme } from '@coinbase/cds-mobile/hooks/useTheme';
import { Icon } from '@coinbase/cds-mobile/icons/Icon';
import { Box } from '@coinbase/cds-mobile/layout/Box';
import { HStack } from '@coinbase/cds-mobile/layout/HStack';
import { VStack } from '@coinbase/cds-mobile/layout/VStack';
import { Pressable } from '@coinbase/cds-mobile/system/Pressable';
import { Text } from '@coinbase/cds-mobile/typography/Text';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { CONVICTIONS } from '@/lib/position-form';

export type Conviction = (typeof CONVICTIONS)[number];

export const CONVICTION_LABEL: Record<Conviction, string> = {
  low: '낮음',
  medium: '보통',
  high: '높음',
};

const SEGMENT_SIZE = {
  s: { width: 10, height: 5, gap: 3 },
  l: { width: 16, height: 8, gap: 4 },
};

const styles = StyleSheet.create({
  segments: { flexDirection: 'row', alignItems: 'center' },
  option: { flex: 1 },
  check: { position: 'absolute', top: 8, right: 8 },
});

type ConvictionSegmentsProps = { level: Conviction; size?: keyof typeof SEGMENT_SIZE };

export function ConvictionSegments({ level, size = 's' }: ConvictionSegmentsProps) {
  const theme = useTheme();
  const { width, height, gap } = SEGMENT_SIZE[size];
  const filled = CONVICTIONS.indexOf(level);

  return (
    <View
      style={[styles.segments, { gap }]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants">
      {CONVICTIONS.map((step, index) => (
        <View
          key={step}
          style={{
            width,
            height,
            borderRadius: height / 2,
            backgroundColor: index <= filled ? theme.color.bgPrimary : theme.color.bgLine,
          }}
        />
      ))}
    </View>
  );
}

type ConvictionOptionProps = {
  level: Conviction;
  selected: boolean;
  onSelect: (level: Conviction) => void;
};

function ConvictionOption({ level, selected, onSelect }: ConvictionOptionProps) {
  const lift = useSharedValue(0);
  const scale = useSharedValue(1);
  const tilt = useSharedValue(0);
  const motion = useAnimatedStyle(() => ({
    transform: [{ translateY: lift.get() }, { scale: scale.get() }, { rotate: `${tilt.get()}deg` }],
  }));

  function play() {
    if (level === 'low') {
      lift.set(withSequence(withTiming(-2, { duration: 120 }), withTiming(0, { duration: 130 })));
    } else if (level === 'medium') {
      scale.set(
        withSequence(withTiming(1.14, { duration: 145 }), withTiming(1, { duration: 175 })),
      );
    } else {
      scale.set(
        withSequence(
          withTiming(1.32, { duration: 165 }),
          withTiming(0.94, { duration: 140 }),
          withTiming(1.08, { duration: 125 }),
          withTiming(1, { duration: 120 }),
        ),
      );
      tilt.set(
        withSequence(
          withTiming(-4, { duration: 165 }),
          withTiming(2, { duration: 140 }),
          withTiming(0, { duration: 245 }),
        ),
      );
    }
  }

  return (
    <VStack gap={1} style={styles.option}>
      <Pressable
        block
        noScaleOnPress
        alignItems="center"
        justifyContent="center"
        height={88}
        borderRadius={300}
        borderWidth={100}
        borderColor={selected ? 'bgLinePrimary' : 'bgLine'}
        background="bg"
        accessibilityRole="radio"
        accessibilityState={{ selected }}
        accessibilityLabel={CONVICTION_LABEL[level]}
        onPress={() => {
          if (!selected) {
            play();
          }
          onSelect(level);
        }}>
        <Animated.View style={motion}>
          <ConvictionSegments level={level} size="l" />
        </Animated.View>
      </Pressable>
      {selected && (
        <Box style={styles.check} pointerEvents="none">
          <Icon name="checkmark" size="xs" color="fg" />
        </Box>
      )}
      <Text
        font={selected ? 'label1' : 'label2'}
        color={selected ? 'fg' : 'fgMuted'}
        align="center"
        accessibilityElementsHidden
        importantForAccessibility="no">
        {CONVICTION_LABEL[level]}
      </Text>
    </VStack>
  );
}

type ConvictionPickerProps = {
  value?: Conviction;
  onChange: (value: Conviction) => void;
};

export function ConvictionPicker({ value, onChange }: ConvictionPickerProps) {
  return (
    <HStack gap={1} accessibilityRole="radiogroup" accessibilityLabel="확신도">
      {CONVICTIONS.map((level) => (
        <ConvictionOption
          key={level}
          level={level}
          selected={level === value}
          onSelect={onChange}
        />
      ))}
    </HStack>
  );
}
