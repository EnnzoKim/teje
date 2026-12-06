import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { MilestoneSteps } from '@/components/milestone-steps';
import { WeightBar } from '@/components/weight-bar';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { currentWeight, formatWeight } from '@/lib/portfolio';
import { assumptions, positions, theses } from '@/mock/data';

const SAMPLE_POSITION_ID = 'pos-iren';
const SAMPLE_SCALE_MAX = 40;

export function EmptyHome() {
  const theme = useTheme();
  const router = useRouter();

  const position = positions.find((item) => item.id === SAMPLE_POSITION_ID);
  const thesis = theses.find((item) => item.positionId === SAMPLE_POSITION_ID);
  const assumption = assumptions.find((item) => item.thesisId === thesis?.id);
  const weight = position ? currentWeight(position, positions) : null;

  return (
    <>
      <View
        style={[
          styles.card,
          { backgroundColor: theme.backgroundElement, borderColor: theme.border },
        ]}>
        <Text style={[styles.title, { color: theme.text }]}>첫 종목을 추가하세요</Text>
        <Text style={[styles.body, { color: theme.textSecondary }]}>
          매수 이유 한 줄과 가정 하나면 됩니다
        </Text>
        <Pressable
          onPress={() => router.push('/add-position')}
          style={({ pressed }) => [
            styles.button,
            { backgroundColor: theme.primary },
            pressed && styles.pressed,
          ]}>
          <Text style={[styles.buttonLabel, { color: theme.background }]}>종목 추가</Text>
        </Pressable>
      </View>

      {position && thesis && assumption && (
        <View style={styles.sample}>
          <View
            style={[
              styles.card,
              { backgroundColor: theme.backgroundElement, borderColor: theme.border },
            ]}>
            <View style={styles.sampleHeader}>
              <Text style={[styles.ticker, { color: theme.text }]}>{position.ticker}</Text>
              <Text style={[styles.caption, { color: theme.textSecondary }]}>{position.name}</Text>
              <View style={[styles.tag, { backgroundColor: theme.backgroundSelected }]}>
                <Text style={[styles.tagText, { color: theme.textSecondary }]}>예시</Text>
              </View>
            </View>

            <View style={styles.field}>
              <Text style={[styles.fieldLabel, { color: theme.textTertiary }]}>매수 이유</Text>
              <Text style={[styles.fieldValue, { color: theme.text }]}>{thesis.reason}</Text>
            </View>

            <View style={styles.field}>
              <Text style={[styles.fieldLabel, { color: theme.textTertiary }]}>핵심 가정</Text>
              <Text style={[styles.fieldValue, { color: theme.text }]}>{assumption.content}</Text>
              <MilestoneSteps stages={assumption.stages} currentStage={assumption.currentStage} />
            </View>

            {weight !== null && position.targetWeight !== null && position.tolerance !== null && (
              <View style={styles.field}>
                <View style={styles.weightHeader}>
                  <Text style={[styles.fieldLabel, { color: theme.textTertiary }]}>비중</Text>
                  <Text style={[styles.caption, { color: theme.textSecondary }]}>
                    {`${formatWeight(weight)} / ${position.targetWeight}%`}
                  </Text>
                </View>
                <WeightBar
                  current={weight}
                  target={position.targetWeight}
                  tolerance={position.tolerance}
                  scaleMax={SAMPLE_SCALE_MAX}
                />
              </View>
            )}
          </View>
        </View>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: Spacing.three,
    borderWidth: StyleSheet.hairlineWidth,
    padding: Spacing.three + Spacing.one,
    gap: Spacing.three,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  body: {
    fontSize: 15,
    lineHeight: 22,
  },
  button: {
    alignItems: 'center',
    paddingVertical: Spacing.three - Spacing.half,
    borderRadius: Spacing.two + Spacing.one,
  },
  pressed: {
    opacity: 0.8,
  },
  buttonLabel: {
    fontSize: 16,
    fontWeight: '700',
  },
  sample: {
    gap: Spacing.two + Spacing.half,
  },
  sampleHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  ticker: {
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  caption: {
    fontSize: 13,
    fontVariant: ['tabular-nums'],
  },
  tag: {
    marginLeft: 'auto',
    paddingHorizontal: Spacing.two - Spacing.half,
    paddingVertical: Spacing.half,
    borderRadius: Spacing.one + Spacing.half,
  },
  tagText: {
    fontSize: 11,
    fontWeight: '700',
  },
  field: {
    gap: Spacing.two - Spacing.half,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  fieldValue: {
    fontSize: 15,
    fontWeight: '500',
    lineHeight: 21,
  },
  weightHeader: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
  },
});
