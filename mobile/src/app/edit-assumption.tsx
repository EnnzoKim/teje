import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BackButton } from '@/components/back-button';
import { Choices, Field, PrimaryButton, Segmented } from '@/components/form';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { usePortfolioStore } from '@/store/portfolio';
import type { Status } from '@/types';

const STATUS_OPTIONS: { value: Status; label: string }[] = [
  { value: 'valid', label: '유효' },
  { value: 'caution', label: '주의' },
  { value: 'broken', label: '깨짐' },
];

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function parseStages(value: string): string[] {
  return value
    .split(',')
    .map((stage) => stage.trim())
    .filter((stage) => stage !== '');
}

export default function EditAssumptionScreen() {
  const theme = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ id?: string; positionId?: string }>();

  const assumption = usePortfolioStore((state) =>
    state.assumptions.find((item) => item.id === params.id),
  );
  const addAssumption = usePortfolioStore((state) => state.addAssumption);
  const updateAssumption = usePortfolioStore((state) => state.updateAssumption);

  const [content, setContent] = useState(assumption?.content ?? '');
  const [stagesText, setStagesText] = useState((assumption?.stages ?? []).join(', '));
  const [currentStage, setCurrentStage] = useState(assumption?.currentStage ?? 0);
  const [deadline, setDeadline] = useState(assumption?.deadline ?? '');
  const [status, setStatus] = useState<Status>(assumption?.status ?? 'valid');

  const stages = parseStages(stagesText);
  const stageIndex = Math.min(currentStage, Math.max(stages.length - 1, 0));
  const ready = content.trim() !== '' && (deadline.trim() === '' || DATE_PATTERN.test(deadline));

  function save() {
    const input = {
      content: content.trim(),
      stages,
      currentStage: stageIndex,
      deadline: deadline.trim() === '' ? null : deadline,
      status,
    };
    if (assumption) {
      updateAssumption(assumption.id, input);
    } else if (params.positionId) {
      addAssumption(params.positionId, input);
    }
    router.back();
  }

  return (
    <View style={[styles.screen, { backgroundColor: theme.background, paddingTop: insets.top }]}>
      <View style={styles.topBar}>
        <BackButton onPress={() => router.back()} />
      </View>

      <ScrollView
        contentInsetAdjustmentBehavior="never"
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + Spacing.five }]}>
        <Text style={[styles.title, { color: theme.text }]}>가정</Text>

        <Field
          label="내용"
          placeholder="무엇이 맞아야 하나요?"
          value={content}
          onChangeText={setContent}
          multiline
        />
        <Field
          label="단계"
          placeholder="계약, 통전, 핸드오버, 매출 인식"
          value={stagesText}
          onChangeText={setStagesText}
        />
        {stages.length > 0 && (
          <Choices
            label="지금 단계"
            options={stages.map((stage, index) => ({ value: String(index), label: stage }))}
            selected={[String(stageIndex)]}
            onToggle={(value) => setCurrentStage(Number(value))}
          />
        )}
        <Field
          label="기한"
          placeholder="2027-03-31"
          value={deadline}
          onChangeText={setDeadline}
          keyboardType="numbers-and-punctuation"
        />
        <Segmented label="상태" options={STATUS_OPTIONS} value={status} onChange={setStatus} />

        <PrimaryButton label="저장" disabled={!ready} onPress={save} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  topBar: {
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.three,
  },
  content: {
    paddingHorizontal: Spacing.three + Spacing.one,
    paddingTop: Spacing.two,
    gap: Spacing.three + Spacing.one,
  },
  title: {
    fontSize: 26,
    fontWeight: '700',
    letterSpacing: -0.4,
    paddingHorizontal: Spacing.one,
  },
});
