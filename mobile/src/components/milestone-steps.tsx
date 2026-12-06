import { StyleSheet, Text, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type MilestoneStepsProps = {
  stages: string[];
  currentStage: number;
};

export function MilestoneSteps({ stages, currentStage }: MilestoneStepsProps) {
  const theme = useTheme();

  return (
    <View style={styles.container}>
      {stages.map((stage, index) => {
        const reached = index <= currentStage;
        const isCurrent = index === currentStage;
        return (
          <View key={stage} style={styles.step}>
            <View
              style={[
                styles.bar,
                { backgroundColor: reached ? theme.primary : theme.backgroundSelected },
              ]}
            />
            <Text
              numberOfLines={1}
              style={[
                styles.label,
                { color: reached ? theme.text : theme.textTertiary },
                isCurrent && styles.currentLabel,
              ]}>
              {stage}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    gap: Spacing.one,
  },
  step: {
    flex: 1,
    gap: Spacing.one + Spacing.half,
  },
  bar: {
    height: 4,
    borderRadius: 2,
  },
  label: {
    fontSize: 12,
    fontWeight: '500',
  },
  currentLabel: {
    fontWeight: '700',
  },
});
