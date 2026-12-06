import { useLocalSearchParams, useRouter } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BackButton } from '@/components/back-button';
import { Field, PrimaryButton, Segmented } from '@/components/form';
import { Section, SectionRow } from '@/components/section';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { daysUntil, formatDate, formatDateWithWeekday, formatDday } from '@/lib/date';
import { checkPoints } from '@/mock/ai';
import { usePortfolioStore } from '@/store/portfolio';
import type { Status } from '@/types';

const STATUS_OPTIONS: { value: Status; label: string }[] = [
  { value: 'valid', label: '유효' },
  { value: 'caution', label: '주의' },
  { value: 'broken', label: '깨짐' },
];

export default function EventDetailScreen() {
  const theme = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [draft, setDraft] = useState('');
  const [result, setResult] = useState<Status>('valid');
  const [note, setNote] = useState('');

  const event = usePortfolioStore((state) => state.events.find((item) => item.id === id));
  const positions = usePortfolioStore((state) => state.positions);
  const theses = usePortfolioStore((state) => state.theses);
  const allAssumptions = usePortfolioStore((state) => state.assumptions);
  const allCheckItems = usePortfolioStore((state) => state.checkItems);
  const dismissedSuggestionIds = usePortfolioStore((state) => state.dismissedSuggestionIds);
  const addCheckItem = usePortfolioStore((state) => state.addCheckItem);
  const removeCheckItem = usePortfolioStore((state) => state.removeCheckItem);
  const dismissSuggestion = usePortfolioStore((state) => state.dismissSuggestion);
  const checkEvent = usePortfolioStore((state) => state.checkEvent);

  const position = positions.find((item) => item.id === event?.positionId);
  const thesis = theses.find((item) => item.positionId === event?.positionId);
  const assumptions = allAssumptions.filter((item) => item.thesisId === thesis?.id);
  const checkItems = allCheckItems.filter((item) => item.eventId === id);
  const suggestions = event
    ? checkPoints(event.id, assumptions).filter(
        (point) =>
          !dismissedSuggestionIds.includes(point.id) &&
          !checkItems.some((item) => item.fromAi && item.assumptionId === point.assumptionId),
      )
    : [];
  const isPast = event ? daysUntil(event.date) < 0 : false;
  const assumptionById = new Map(assumptions.map((item) => [item.id, item.content]));

  function addDraft() {
    const text = draft.trim();
    if (!event || text === '') return;
    addCheckItem({ eventId: event.id, assumptionId: null, text, fromAi: false });
    setDraft('');
  }

  return (
    <View style={[styles.screen, { backgroundColor: theme.background, paddingTop: insets.top }]}>
      <View style={styles.topBar}>
        <BackButton onPress={() => router.back()} />
      </View>

      {event && (
        <ScrollView
          contentInsetAdjustmentBehavior="never"
          keyboardShouldPersistTaps="handled"
          automaticallyAdjustKeyboardInsets
          contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + Spacing.five }]}>
          <View style={styles.header}>
            <Text style={[styles.caption, { color: theme.textSecondary }]}>{position?.ticker}</Text>
            <Text style={[styles.title, { color: theme.text }]}>{event.title}</Text>
            <Text style={[styles.caption, { color: theme.textSecondary }]}>
              {`${formatDateWithWeekday(event.date)} · ${formatDday(event.date)}`}
            </Text>
          </View>

          <Section title="확인할 것">
            {checkItems.map((item, index) => {
              const assumption = item.assumptionId ? assumptionById.get(item.assumptionId) : null;
              return (
                <SectionRow key={item.id} isFirst={index === 0}>
                  <View style={styles.line}>
                    <Text style={[styles.body, styles.grow, { color: theme.text }]}>
                      {item.text}
                    </Text>
                    {item.fromAi && <Sparkle />}
                    <Pressable
                      onPress={() => removeCheckItem(item.id)}
                      hitSlop={Spacing.two}
                      accessibilityLabel="빼기">
                      <SymbolView
                        name={{ ios: 'xmark', android: 'close', web: 'close' }}
                        size={12}
                        tintColor={theme.textTertiary}
                      />
                    </Pressable>
                  </View>
                  {assumption && (
                    <Text numberOfLines={1} style={[styles.caption, { color: theme.textTertiary }]}>
                      {`가정 · ${assumption}`}
                    </Text>
                  )}
                </SectionRow>
              );
            })}

            <SectionRow isFirst={checkItems.length === 0}>
              <View style={styles.line}>
                <TextInput
                  value={draft}
                  onChangeText={setDraft}
                  onSubmitEditing={addDraft}
                  placeholder="직접 추가"
                  placeholderTextColor={theme.textTertiary}
                  returnKeyType="done"
                  style={[styles.body, styles.grow, { color: theme.text }]}
                />
              </View>
            </SectionRow>
          </Section>

          {suggestions.length > 0 && (
            <Section title="제안" ai>
              {suggestions.map((point, index) => (
                <SectionRow key={point.id} isFirst={index === 0}>
                  <Text style={[styles.body, { color: theme.text }]}>{point.question}</Text>
                  <Text numberOfLines={1} style={[styles.caption, { color: theme.textTertiary }]}>
                    {`가정 · ${point.assumption}`}
                  </Text>
                  <View style={styles.actions}>
                    <Pressable
                      onPress={() =>
                        addCheckItem({
                          eventId: event.id,
                          assumptionId: point.assumptionId,
                          text: point.question,
                          fromAi: true,
                        })
                      }
                      style={({ pressed }) => [
                        styles.action,
                        { backgroundColor: theme.primary },
                        pressed && styles.pressed,
                      ]}>
                      <Text style={[styles.actionLabel, { color: theme.background }]}>넣기</Text>
                    </Pressable>
                    <Pressable
                      onPress={() => dismissSuggestion(point.id)}
                      style={({ pressed }) => [
                        styles.action,
                        { backgroundColor: theme.backgroundSelected },
                        pressed && styles.pressed,
                      ]}>
                      <Text style={[styles.actionLabel, { color: theme.textSecondary }]}>무시</Text>
                    </Pressable>
                  </View>
                </SectionRow>
              ))}
            </Section>
          )}

          {isPast && (
            <Section title="점검">
              {event.check ? (
                <SectionRow isFirst>
                  <View style={styles.line}>
                    <View
                      style={[styles.statusDot, { backgroundColor: theme[event.check.result] }]}
                    />
                    <Text style={[styles.body, styles.grow, { color: theme.text }]}>
                      {STATUS_OPTIONS.find((option) => option.value === event.check?.result)?.label}
                    </Text>
                    <Text style={[styles.caption, { color: theme.textTertiary }]}>
                      {formatDate(event.check.checkedAt)}
                    </Text>
                  </View>
                  {event.check.note !== '' && (
                    <Text style={[styles.body, { color: theme.textSecondary }]}>
                      {event.check.note}
                    </Text>
                  )}
                </SectionRow>
              ) : (
                <View style={styles.checkForm}>
                  <Segmented
                    label="가정이 아직 유효한가요?"
                    options={STATUS_OPTIONS}
                    value={result}
                    onChange={setResult}
                  />
                  <Field label="메모" value={note} onChangeText={setNote} multiline />
                  <PrimaryButton
                    label="점검 완료"
                    disabled={false}
                    onPress={() => checkEvent(event.id, result, note.trim())}
                  />
                </View>
              )}
            </Section>
          )}
        </ScrollView>
      )}
    </View>
  );
}

function Sparkle() {
  const theme = useTheme();

  return (
    <SymbolView
      name={{ ios: 'sparkles', android: 'auto_awesome', web: 'auto_awesome' }}
      size={13}
      tintColor={theme.textTertiary}
    />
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
    gap: Spacing.five,
  },
  header: {
    gap: Spacing.one,
    paddingHorizontal: Spacing.one,
  },
  title: {
    fontSize: 26,
    fontWeight: '700',
    letterSpacing: -0.4,
  },
  line: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two + Spacing.one,
  },
  grow: {
    flex: 1,
  },
  body: {
    fontSize: 15,
    lineHeight: 21,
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
  checkForm: {
    paddingVertical: Spacing.three,
    gap: Spacing.three,
  },
  actions: {
    flexDirection: 'row',
    gap: Spacing.two,
    marginTop: Spacing.two,
  },
  action: {
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderRadius: Spacing.two + Spacing.half,
  },
  actionLabel: {
    fontSize: 14,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.6,
  },
});
