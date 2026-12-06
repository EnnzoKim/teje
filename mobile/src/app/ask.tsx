import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BackButton } from '@/components/back-button';
import { Choices } from '@/components/form';
import { Section, SectionRow } from '@/components/section';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { ASK_QUESTIONS, askTeje, type AskQuestion } from '@/mock/ai';
import { usePortfolioStore } from '@/store/portfolio';

export default function AskScreen() {
  const theme = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [question, setQuestion] = useState<AskQuestion | null>(null);

  const positions = usePortfolioStore((state) => state.positions);
  const theses = usePortfolioStore((state) => state.theses);
  const assumptions = usePortfolioStore((state) => state.assumptions);
  const scraps = usePortfolioStore((state) => state.scraps);

  const answers = question ? askTeje(question, { positions, theses, assumptions, scraps }) : [];

  return (
    <View style={[styles.screen, { backgroundColor: theme.background, paddingTop: insets.top }]}>
      <View style={styles.topBar}>
        <BackButton onPress={() => router.back()} />
      </View>

      <ScrollView
        contentInsetAdjustmentBehavior="never"
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + Spacing.five }]}>
        <Text style={[styles.title, { color: theme.text }]}>내 기록에 묻기</Text>

        <Choices
          label="질문"
          ai
          options={ASK_QUESTIONS}
          selected={question ? [question] : []}
          onToggle={setQuestion}
        />

        {question && (
          <Section title="답" ai>
            {answers.length === 0 && (
              <Text style={[styles.empty, { color: theme.textSecondary }]}>없음</Text>
            )}
            {answers.map((answer, index) => (
              <SectionRow key={answer.id} isFirst={index === 0}>
                <View style={styles.line}>
                  <Text style={[styles.ticker, { color: theme.text }]}>{answer.ticker}</Text>
                  <Text style={[styles.caption, { color: theme.textTertiary }]}>
                    {answer.source}
                  </Text>
                </View>
                <Text style={[styles.body, { color: theme.text }]}>{answer.text}</Text>
              </SectionRow>
            ))}
          </Section>
        )}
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
    gap: Spacing.four,
  },
  title: {
    fontSize: 26,
    fontWeight: '700',
    letterSpacing: -0.4,
    paddingHorizontal: Spacing.one,
  },
  line: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  ticker: {
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  body: {
    fontSize: 15,
    lineHeight: 21,
  },
  caption: {
    fontSize: 13,
    fontVariant: ['tabular-nums'],
  },
  empty: {
    fontSize: 15,
    paddingVertical: Spacing.three,
  },
});
