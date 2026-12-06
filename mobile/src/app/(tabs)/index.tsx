import { useRouter } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { DevDataToggle } from '@/components/dev-data-toggle';
import { EmptyHome } from '@/components/empty-home';
import { Section, SectionRow } from '@/components/section';
import { BottomTabInset, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { daysUntil, formatDday } from '@/lib/date';
import { getReviewItems, type ReviewItem } from '@/lib/review';
import { weeklyDigest } from '@/mock/ai';
import { usePortfolioStore } from '@/store/portfolio';

const UPCOMING_EVENT_LIMIT = 5;

export default function HomeScreen() {
  const theme = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const positions = usePortfolioStore((state) => state.positions);
  const theses = usePortfolioStore((state) => state.theses);
  const assumptions = usePortfolioStore((state) => state.assumptions);
  const events = usePortfolioStore((state) => state.events);
  const scraps = usePortfolioStore((state) => state.scraps);
  const trades = usePortfolioStore((state) => state.trades);

  const reviewItems = getReviewItems({ positions, theses, assumptions, events });
  const upcomingEvents = events
    .filter((event) => daysUntil(event.date) >= 0)
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, UPCOMING_EVENT_LIMIT);
  const tickerById = new Map(positions.map((position) => [position.id, position.ticker]));
  const digest = weeklyDigest({ events, scraps, trades });

  function openReview(item: ReviewItem) {
    if (item.eventId) {
      router.push({ pathname: '/event/[id]', params: { id: item.eventId } });
    } else {
      router.push({ pathname: '/position/[id]', params: { id: item.positionId } });
    }
  }

  return (
    <ScrollView
      style={{ backgroundColor: theme.background }}
      contentContainerStyle={[
        styles.content,
        {
          paddingTop: insets.top + Spacing.three,
          paddingBottom: insets.bottom + BottomTabInset + Spacing.five,
        },
      ]}>
      {positions.length === 0 ? (
        <EmptyHome />
      ) : (
        <>
          <Pressable
            onPress={() => router.push('/ask')}
            style={({ pressed }) => [
              styles.ask,
              { backgroundColor: theme.backgroundElement, borderColor: theme.border },
              pressed && styles.pressed,
            ]}>
            <SymbolView
              name={{ ios: 'sparkles', android: 'auto_awesome', web: 'auto_awesome' }}
              size={16}
              tintColor={theme.textSecondary}
            />
            <Text style={[styles.title, { color: theme.textSecondary }]}>내 기록에 묻기</Text>
          </Pressable>

          <Section title="점검 필요" count={reviewItems.length}>
            {reviewItems.length === 0 ? (
              <Text style={[styles.empty, { color: theme.textSecondary }]}>없음</Text>
            ) : (
              reviewItems.map((item, index) => (
                <SectionRow key={item.id} isFirst={index === 0}>
                  <Pressable
                    onPress={() => openReview(item)}
                    style={({ pressed }) => [styles.line, pressed && styles.pressed]}>
                    <Text style={[styles.ticker, { color: theme.text }]}>{item.ticker}</Text>
                    <Text numberOfLines={1} style={[styles.title, { color: theme.textSecondary }]}>
                      {item.title}
                    </Text>
                    <Text style={[styles.value, { color: theme.caution }]}>{item.metric}</Text>
                  </Pressable>
                </SectionRow>
              ))
            )}
          </Section>

          <Section title="다가오는 이벤트">
            {upcomingEvents.length === 0 ? (
              <Text style={[styles.empty, { color: theme.textSecondary }]}>없음</Text>
            ) : (
              upcomingEvents.map((event, index) => (
                <SectionRow key={event.id} isFirst={index === 0}>
                  <Pressable
                    onPress={() =>
                      router.push({ pathname: '/event/[id]', params: { id: event.id } })
                    }
                    style={({ pressed }) => [styles.line, pressed && styles.pressed]}>
                    <Text style={[styles.ticker, { color: theme.text }]}>
                      {tickerById.get(event.positionId)}
                    </Text>
                    <Text numberOfLines={1} style={[styles.title, { color: theme.textSecondary }]}>
                      {event.title}
                    </Text>
                    <Text style={[styles.value, { color: theme.primary }]}>
                      {formatDday(event.date)}
                    </Text>
                  </Pressable>
                </SectionRow>
              ))
            )}
          </Section>

          <Section title="이번 주" ai>
            {digest.map((row, index) => (
              <SectionRow key={row.label} isFirst={index === 0}>
                <View style={styles.line}>
                  <Text style={[styles.title, { color: theme.textSecondary }]}>{row.label}</Text>
                  <Text style={[styles.value, { color: theme.primary }]}>{row.value}</Text>
                </View>
              </SectionRow>
            ))}
          </Section>
        </>
      )}

      <DevDataToggle />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: Spacing.three + Spacing.one,
    gap: Spacing.five,
  },
  ask: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.three - Spacing.half,
    borderRadius: Spacing.three,
    borderWidth: StyleSheet.hairlineWidth,
    marginBottom: -Spacing.three,
  },
  line: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two + Spacing.one,
  },
  ticker: {
    width: 60,
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  title: {
    flex: 1,
    fontSize: 15,
  },
  value: {
    fontSize: 15,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  pressed: {
    opacity: 0.6,
  },
  empty: {
    fontSize: 15,
    paddingVertical: Spacing.three,
  },
});
