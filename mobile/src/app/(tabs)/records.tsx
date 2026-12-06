import { useRouter } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Section, SectionRow } from '@/components/section';
import { BottomTabInset, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { formatDate, groupByMonth } from '@/lib/date';
import { formatPrice } from '@/lib/prices';
import { usePortfolioStore } from '@/store/portfolio';
import type { Id, TradeReasonKind } from '@/types';

type RecordKind = 'scrap' | 'trade';

const REASON_KINDS: { value: TradeReasonKind | null; label: string }[] = [
  { value: 'thesis', label: '테제 변화' },
  { value: 'price', label: '가격 움직임' },
  { value: 'opinion', label: '외부 의견' },
  { value: 'emotion', label: '감정' },
  { value: null, label: '분류 안 함' },
];

const KIND_OPTIONS: { value: RecordKind; label: string }[] = [
  { value: 'scrap', label: '스크랩' },
  { value: 'trade', label: '매매' },
];

export default function RecordsScreen() {
  const theme = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [kind, setKind] = useState<RecordKind>('scrap');
  const [positionId, setPositionId] = useState<Id | null>(null);

  const positions = usePortfolioStore((state) => state.positions);
  const assumptions = usePortfolioStore((state) => state.assumptions);
  const allScraps = usePortfolioStore((state) => state.scraps);
  const allTrades = usePortfolioStore((state) => state.trades);

  const tickerById = new Map(positions.map((position) => [position.id, position.ticker]));
  const assumptionById = new Map(assumptions.map((item) => [item.id, item.content]));
  const scrapGroups = groupByMonth(
    allScraps
      .filter((scrap) => positionId === null || scrap.positionIds.includes(positionId))
      .sort((a, b) => b.savedAt.localeCompare(a.savedAt)),
    (scrap) => scrap.savedAt,
  );
  const tradeGroups = groupByMonth(
    allTrades
      .filter((trade) => positionId === null || trade.positionId === positionId)
      .sort((a, b) => b.date.localeCompare(a.date)),
    (trade) => trade.date,
  );
  const filters: { id: Id | null; label: string }[] = [
    { id: null, label: '전체' },
    ...positions.map((position) => ({ id: position.id, label: position.ticker })),
  ];
  const filteredTrades = allTrades.filter(
    (trade) => positionId === null || trade.positionId === positionId,
  );
  const tradeCount = filteredTrades.length;
  const reasonCounts = new Map<TradeReasonKind | null, number>();
  for (const trade of filteredTrades) {
    reasonCounts.set(trade.reasonKind, (reasonCounts.get(trade.reasonKind) ?? 0) + 1);
  }
  const isEmpty = kind === 'scrap' ? scrapGroups.length === 0 : tradeGroups.length === 0;

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      <ScrollView
        style={{ backgroundColor: theme.background }}
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: insets.top + Spacing.three,
            paddingBottom: insets.bottom + BottomTabInset + Spacing.five,
          },
        ]}>
        <View style={styles.controls}>
          <View style={styles.bar}>
            <View style={[styles.segment, { backgroundColor: theme.backgroundElement }]}>
              {KIND_OPTIONS.map((option) => {
                const active = option.value === kind;
                return (
                  <Pressable
                    key={option.value}
                    onPress={() => setKind(option.value)}
                    style={[styles.segmentItem, active && { backgroundColor: theme.primary }]}>
                    <Text
                      style={[
                        styles.segmentLabel,
                        { color: active ? theme.background : theme.textSecondary },
                      ]}>
                      {option.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={styles.filters}>
            {filters.map((filter) => {
              const active = filter.id === positionId;
              return (
                <Pressable
                  key={filter.id ?? 'all'}
                  onPress={() => setPositionId(filter.id)}
                  style={[styles.chip, { borderColor: active ? theme.primary : theme.border }]}>
                  <Text
                    style={[
                      styles.chipLabel,
                      { color: active ? theme.text : theme.textSecondary },
                    ]}>
                    {filter.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {isEmpty && <Text style={[styles.empty, { color: theme.textSecondary }]}>없음</Text>}

        {kind === 'scrap' &&
          scrapGroups.map((group) => (
            <Section key={group.key} title={group.label}>
              {group.items.map((scrap, index) => {
                const assumption = assumptionById.get(scrap.assumptionIds[0]);
                const moreAssumptions = scrap.assumptionIds.length - 1;
                return (
                  <SectionRow key={scrap.id} isFirst={index === 0}>
                    <Pressable
                      onPress={() =>
                        router.push({
                          pathname: '/position/[id]',
                          params: { id: positionId ?? scrap.positionIds[0] },
                        })
                      }
                      style={({ pressed }) => [styles.rowBody, pressed && styles.pressed]}>
                      <View style={styles.line}>
                        <Text style={[styles.ticker, { color: theme.text }]}>
                          {scrap.positionIds.map((item) => tickerById.get(item)).join(' · ')}
                        </Text>
                        <View style={[styles.tag, { backgroundColor: theme.backgroundSelected }]}>
                          <Text style={[styles.tagText, { color: theme.textSecondary }]}>
                            {scrap.kind === 'fact' ? '사실' : '주장 · 확인 대기'}
                          </Text>
                        </View>
                        <View style={styles.grow} />
                        <Text style={[styles.caption, { color: theme.textTertiary }]}>
                          {formatDate(scrap.savedAt)}
                        </Text>
                      </View>
                      <Text numberOfLines={2} style={[styles.body, { color: theme.text }]}>
                        {scrap.summary}
                      </Text>
                      {assumption && (
                        <Text
                          numberOfLines={1}
                          style={[styles.caption, { color: theme.textTertiary }]}>
                          {`가정 · ${assumption}${moreAssumptions > 0 ? ` 외 ${moreAssumptions}` : ''}`}
                        </Text>
                      )}
                    </Pressable>
                  </SectionRow>
                );
              })}
            </Section>
          ))}

        {kind === 'trade' && tradeCount > 0 && (
          <Section title="돌아보기" ai>
            {REASON_KINDS.map((item, index) => (
              <SectionRow key={item.label} isFirst={index === 0}>
                <View style={styles.line}>
                  <Text style={[styles.body, styles.grow, { color: theme.textSecondary }]}>
                    {item.label}
                  </Text>
                  <Text style={[styles.ticker, { color: theme.text }]}>
                    {`${reasonCounts.get(item.value) ?? 0}`}
                  </Text>
                </View>
              </SectionRow>
            ))}
          </Section>
        )}

        {kind === 'trade' &&
          tradeGroups.map((group) => (
            <Section key={group.key} title={group.label}>
              {group.items.map((trade, index) => (
                <SectionRow key={trade.id} isFirst={index === 0}>
                  <Pressable
                    onPress={() =>
                      router.push({ pathname: '/position/[id]', params: { id: trade.positionId } })
                    }
                    style={({ pressed }) => [styles.rowBody, pressed && styles.pressed]}>
                    <View style={styles.line}>
                      <Text style={[styles.ticker, { color: theme.text }]}>
                        {tickerById.get(trade.positionId)}
                      </Text>
                      <Text style={[styles.caption, { color: theme.textSecondary }]}>
                        {`${trade.side === 'buy' ? '매수' : '매도'} ${trade.quantity.toLocaleString('en-US')}주 · ${formatPrice(trade.price)}`}
                      </Text>
                      <View style={styles.grow} />
                      <Text style={[styles.caption, { color: theme.textTertiary }]}>
                        {formatDate(trade.date)}
                      </Text>
                    </View>
                    <Text numberOfLines={2} style={[styles.body, { color: theme.text }]}>
                      {trade.reason}
                    </Text>
                  </Pressable>
                </SectionRow>
              ))}
            </Section>
          ))}
      </ScrollView>
      {kind === 'scrap' && (
        <Pressable
          onPress={() =>
            router.push({
              pathname: '/add-record',
              params: positionId ? { kind: 'scrap', positionId } : { kind: 'scrap' },
            })
          }
          accessibilityLabel="스크랩 추가"
          style={({ pressed }) => [
            styles.fab,
            {
              backgroundColor: theme.primary,
              bottom: insets.bottom + Spacing.two + Spacing.one,
            },
            pressed && styles.pressed,
          ]}>
          <SymbolView
            name={{ ios: 'plus', android: 'add', web: 'add' }}
            size={22}
            weight="semibold"
            tintColor={theme.background}
          />
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: Spacing.three + Spacing.one,
    gap: Spacing.four,
  },
  controls: {
    gap: Spacing.three,
  },
  screen: {
    flex: 1,
  },
  fab: {
    position: 'absolute',
    right: Spacing.three + Spacing.one,
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000000',
    shadowOpacity: 0.18,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two + Spacing.one,
  },
  segment: {
    flex: 1,
    flexDirection: 'row',
    padding: Spacing.one,
    borderRadius: Spacing.three,
  },
  segmentItem: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: Spacing.two,
    borderRadius: Spacing.two + Spacing.one,
  },
  segmentLabel: {
    fontSize: 15,
    fontWeight: '700',
  },
  filters: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  chip: {
    paddingHorizontal: Spacing.two + Spacing.one,
    paddingVertical: Spacing.one + Spacing.half,
    borderRadius: Spacing.three,
    borderWidth: 1,
  },
  chipLabel: {
    fontSize: 13,
    fontWeight: '700',
  },
  rowBody: {
    gap: Spacing.one,
  },
  pressed: {
    opacity: 0.6,
  },
  line: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  grow: {
    flex: 1,
  },
  ticker: {
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  tag: {
    paddingHorizontal: Spacing.two - Spacing.half,
    paddingVertical: Spacing.half,
    borderRadius: Spacing.one + Spacing.half,
  },
  tagText: {
    fontSize: 11,
    fontWeight: '700',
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
    paddingHorizontal: Spacing.one,
  },
});
