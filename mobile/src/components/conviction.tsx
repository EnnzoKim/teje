import { useTheme } from '@coinbase/cds-mobile/hooks/useTheme';
import { Icon } from '@coinbase/cds-mobile/icons/Icon';
import { Box } from '@coinbase/cds-mobile/layout/Box';
import { HStack } from '@coinbase/cds-mobile/layout/HStack';
import { VStack } from '@coinbase/cds-mobile/layout/VStack';
import { Pressable } from '@coinbase/cds-mobile/system/Pressable';
import { Text } from '@coinbase/cds-mobile/typography/Text';
import { StyleSheet } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Line, Path } from 'react-native-svg';

import { CONVICTIONS } from '@/lib/position-form';

export type Conviction = (typeof CONVICTIONS)[number];

export const CONVICTION_LABEL: Record<Conviction, string> = {
  low: '낮음',
  medium: '보통',
  high: '높음',
};

const METER = {
  s: { width: 28, stroke: 3, needle: false },
  l: { width: 52, stroke: 5.5, needle: true },
};

const styles = StyleSheet.create({
  option: { flex: 1 },
  check: { position: 'absolute', top: 8, right: 8 },
});

type ConvictionMeterProps = { level: Conviction; size?: keyof typeof METER };

export function ConvictionMeter({ level, size = 's' }: ConvictionMeterProps) {
  const theme = useTheme();
  const { width, stroke, needle } = METER[size];
  const fraction = (CONVICTIONS.indexOf(level) + 1) / CONVICTIONS.length;
  const angle = Math.PI * (1 - fraction);
  const pivot = needle ? width * 0.065 : 0;
  const center = width / 2;
  const baseline = center;
  const radius = center - stroke / 2;
  const point = (length: number) =>
    `${center + length * Math.cos(angle)} ${baseline - length * Math.sin(angle)}`;
  const arcTo = (end: string) => `M ${stroke / 2} ${baseline} A ${radius} ${radius} 0 0 1 ${end}`;
  const [needleX, needleY] = point(radius * 0.62).split(' ');

  return (
    <Svg
      width={width}
      height={baseline + pivot}
      accessibilityElementsHidden
      importantForAccessibility="no">
      <Path
        d={arcTo(`${width - stroke / 2} ${baseline}`)}
        stroke={theme.color.bgLine}
        strokeWidth={stroke}
        fill="none"
      />
      <Path
        d={arcTo(point(radius))}
        stroke={theme.color.bgPrimary}
        strokeWidth={stroke}
        fill="none"
      />
      {needle && (
        <>
          <Line
            x1={center}
            y1={baseline}
            x2={needleX}
            y2={needleY}
            stroke={theme.color.bgPrimary}
            strokeWidth={2}
            strokeLinecap="round"
          />
          <Circle cx={center} cy={baseline} r={pivot} fill={theme.color.bgPrimary} />
        </>
      )}
    </Svg>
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
          <ConvictionMeter level={level} size="l" />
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
