import { useLocalSearchParams, useRouter } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BackButton } from '@/components/back-button';
import { MilestoneSteps } from '@/components/milestone-steps';
import { PositionCard } from '@/components/position-card';
import { ProposalActions } from '@/components/proposal-actions';
import { Section, SectionRow } from '@/components/section';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { daysUntil, formatDate, formatDday } from '@/lib/date';
import { weightScale } from '@/lib/portfolio';
import { formatPrice } from '@/lib/prices';
import { STALE_THESIS_DAYS } from '@/lib/review';
import { proposeChanges, redTeam, suggestEvents } from '@/mock/ai';
import { usePortfolioStore } from '@/store/portfolio';

export default function PositionDetailScreen() {
  const theme = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();

  const positions = usePortfolioStore((state) => state.positions);
  const theses = usePortfolioStore((state) => state.theses);
  const allAssumptions = usePortfolioStore((state) => state.assumptions);
  const allEvents = usePortfolioStore((state) => state.events);
  const allScraps = usePortfolioStore((state) => state.scraps);
  const allTrades = usePortfolioStore((state) => state.trades);
  const dismissedSuggestionIds = usePortfolioStore((state) => state.dismissedSuggestionIds);
  const addEvent = usePortfolioStore((state) => state.addEvent);
  const dismissSuggestion = usePortfolioStore((state) => state.dismissSuggestion);
  const updateAssumption = usePortfolioStore((state) => state.updateAssumption);
  const checkThesis = usePortfolioStore((state) => state.checkThesis);

  const position = positions.find((item) => item.id === id);
  const thesis = theses.find((item) => item.positionId === id);
  const assumptions = allAssumptions.filter((item) => item.thesisId === thesis?.id);
  const scraps = allScraps
    .filter((scrap) => id !== undefined && scrap.positionIds.includes(id))
    .sort((a, b) => b.savedAt.localeCompare(a.savedAt));
  const trades = allTrades
    .filter((trade) => trade.positionId === id)
    .sort((a, b) => b.date.localeCompare(a.date));
  const events = allEvents
    .filter((event) => event.positionId === id)
    .sort((a, b) => a.date.localeCompare(b.date));
  const pendingEvents = events.filter((event) => daysUntil(event.date) < 0 && !event.check);
  const upcomingEvents = events.filter((event) => daysUntil(event.date) >= 0);
  const eventSuggestions = position
    ? suggestEvents(position).filter(
        (suggestion) =>
          !dismissedSuggestionIds.includes(suggestion.id) &&
          !events.some((event) => event.title === suggestion.title),
      )
    : [];
  const proposals = proposeChanges(assumptions, scraps).filter(
    (proposal) => !dismissedSuggestionIds.includes(proposal.id),
  );
  const rebuttals = redTeam(assumptions);
  const daysSinceCheck = thesis ? -daysUntil(thesis.lastCheckedAt) : 0;

  return (
    <View style={[styles.screen, { backgroundColor: theme.background, paddingTop: insets.top }]}>
      <View style={styles.topBar}>
        <BackButton onPress={() => router.back()} />
        <Pressable
          onPress={() => router.push({ pathname: '/edit-position', params: { id } })}
          hitSlop={Spacing.two}>
          <Text style={[styles.edit, { color: theme.text }]}>편집</Text>
        </Pressable>
      </View>

      {position && (
        <ScrollView
          contentInsetAdjustmentBehavior="never"
          contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + Spacing.five }]}>
          <PositionCard
            position={position}
            positions={positions}
            thesis={thesis}
            scaleMax={weightScale(positions)}
          />

          {proposals.length > 0 && (
            <Section title="제안" ai>
              {proposals.map((proposal, index) => (
                <SectionRow key={proposal.id} isFirst={index === 0}>
                  <Text style={[styles.strong, { color: theme.text }]}>{proposal.title}</Text>
                  <Text numberOfLines={1} style={[styles.caption, { color: theme.textTertiary }]}>
                    {`가정 · ${proposal.assumption}`}
                  </Text>
                  <Text style={[styles.caption, { color: theme.textSecondary }]}>
                    {`“${proposal.evidence}”`}
                  </Text>
                  <ProposalActions
                    acceptLabel="승인"
                    onAccept={() => {
                      updateAssumption(proposal.assumptionId, proposal.patch);
                      dismissSuggestion(proposal.id);
                    }}
                    onDismiss={() => dismissSuggestion(proposal.id)}
                  />
                </SectionRow>
              ))}
            </Section>
          )}

          <Section
            title="이벤트"
            ai
            onAdd={() =>
              router.push({ pathname: '/add-record', params: { kind: 'event', positionId: id } })
            }>
            {events.length === 0 && eventSuggestions.length === 0 && (
              <Text style={[styles.empty, { color: theme.textSecondary }]}>없음</Text>
            )}

            {[...pendingEvents, ...upcomingEvents].map((event, index) => {
              const pending = daysUntil(event.date) < 0;
              return (
                <SectionRow key={event.id} isFirst={index === 0}>
                  <Pressable
                    onPress={() =>
                      router.push({ pathname: '/event/[id]', params: { id: event.id } })
                    }
                    style={({ pressed }) => [styles.line, pressed && styles.pressed]}>
                    <Text style={[styles.body, styles.grow, { color: theme.text }]}>
                      {event.title}
                    </Text>
                    <Text
                      style={[styles.value, { color: pending ? theme.caution : theme.primary }]}>
                      {pending ? '점검' : formatDday(event.date)}
                    </Text>
                    <SymbolView
                      name={{
                        ios: 'chevron.right',
                        android: 'chevron_right',
                        web: 'chevron_right',
                      }}
                      size={12}
                      tintColor={theme.textTertiary}
                    />
                  </Pressable>
                </SectionRow>
              );
            })}

            {eventSuggestions.map((suggestion, index) => (
              <SectionRow
                key={suggestion.id}
                isFirst={pendingEvents.length + upcomingEvents.length === 0 && index === 0}>
                <View style={styles.line}>
                  <Text style={[styles.body, { color: theme.text }]}>{suggestion.title}</Text>
                  <View style={[styles.tag, { backgroundColor: theme.backgroundSelected }]}>
                    <Text style={[styles.tagText, { color: theme.textSecondary }]}>
                      제안 · 예시
                    </Text>
                  </View>
                  <View style={styles.grow} />
                  <Text style={[styles.value, { color: theme.textSecondary }]}>
                    {formatDate(suggestion.date)}
                  </Text>
                </View>
                <Text style={[styles.caption, { color: theme.textSecondary }]}>
                  {`“${suggestion.quote}”`}
                </Text>
                <Text style={[styles.caption, { color: theme.textTertiary }]}>
                  {suggestion.source}
                </Text>
                <ProposalActions
                  acceptLabel="추가"
                  onAccept={() =>
                    addEvent({
                      positionId: suggestion.positionId,
                      assumptionId: null,
                      title: suggestion.title,
                      date: suggestion.date,
                      kind: suggestion.kind,
                    })
                  }
                  onDismiss={() => dismissSuggestion(suggestion.id)}
                />
              </SectionRow>
            ))}
          </Section>

          {thesis && (
            <Section title="테제">
              <SectionRow isFirst>
                <Text style={[styles.body, { color: theme.text }]}>{thesis.reason}</Text>
              </SectionRow>
              {thesis.breakConditions.map((condition) => (
                <SectionRow key={condition} isFirst={false}>
                  <Text style={[styles.label, { color: theme.broken }]}>깨지는 조건</Text>
                  <Text style={[styles.body, { color: theme.text }]}>{condition}</Text>
                </SectionRow>
              ))}
              <SectionRow isFirst={false}>
                <View style={styles.line}>
                  <Text
                    style={[
                      styles.caption,
                      styles.grow,
                      {
                        color:
                          daysSinceCheck >= STALE_THESIS_DAYS ? theme.caution : theme.textTertiary,
                      },
                    ]}>
                    {daysSinceCheck === 0 ? '오늘 점검' : `${daysSinceCheck}일 전 점검`}
                  </Text>
                  {daysSinceCheck > 0 && (
                    <Pressable onPress={() => checkThesis(position.id)} hitSlop={Spacing.two}>
                      <Text style={[styles.strong, { color: theme.text }]}>아직 유효함</Text>
                    </Pressable>
                  )}
                </View>
              </SectionRow>
            </Section>
          )}

          <Section
            title="가정"
            onAdd={() => router.push({ pathname: '/edit-assumption', params: { positionId: id } })}>
            {assumptions.length === 0 && (
              <Text style={[styles.empty, { color: theme.textSecondary }]}>없음</Text>
            )}
            {assumptions.map((assumption, index) => (
              <SectionRow key={assumption.id} isFirst={index === 0}>
                <Pressable
                  onPress={() =>
                    router.push({ pathname: '/edit-assumption', params: { id: assumption.id } })
                  }
                  style={({ pressed }) => pressed && styles.pressed}>
                  <View style={styles.line}>
                    <View
                      style={[styles.statusDot, { backgroundColor: theme[assumption.status] }]}
                    />
                    <Text style={[styles.body, styles.grow, { color: theme.text }]}>
                      {assumption.content}
                    </Text>
                    {assumption.deadline && (
                      <Text style={[styles.value, { color: theme.textSecondary }]}>
                        {formatDday(assumption.deadline)}
                      </Text>
                    )}
                  </View>
                  {assumption.stages.length > 0 && (
                    <View style={styles.steps}>
                      <MilestoneSteps
                        stages={assumption.stages}
                        currentStage={assumption.currentStage}
                      />
                    </View>
                  )}
                </Pressable>
              </SectionRow>
            ))}
          </Section>

          {rebuttals.length > 0 && (
            <Section title="반론" ai>
              {rebuttals.map((rebuttal, index) => (
                <SectionRow key={rebuttal.id} isFirst={index === 0}>
                  <Text style={[styles.body, { color: theme.text }]}>{rebuttal.claim}</Text>
                  <Text style={[styles.caption, { color: theme.textSecondary }]}>
                    {`확인할 것 · ${rebuttal.indicator}`}
                  </Text>
                  <Text numberOfLines={1} style={[styles.caption, { color: theme.textTertiary }]}>
                    {`가정 · ${rebuttal.assumption}`}
                  </Text>
                </SectionRow>
              ))}
            </Section>
          )}

          <Section
            title="스크랩"
            onAdd={() =>
              router.push({ pathname: '/add-record', params: { kind: 'scrap', positionId: id } })
            }>
            {scraps.length === 0 && (
              <Text style={[styles.empty, { color: theme.textSecondary }]}>없음</Text>
            )}
            {scraps.map((scrap, index) => (
              <SectionRow key={scrap.id} isFirst={index === 0}>
                <View style={styles.line}>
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
              </SectionRow>
            ))}
          </Section>

          <Section
            title="매매"
            onAdd={() =>
              router.push({ pathname: '/add-record', params: { kind: 'trade', positionId: id } })
            }>
            {trades.length === 0 && (
              <Text style={[styles.empty, { color: theme.textSecondary }]}>없음</Text>
            )}
            {trades.map((trade, index) => (
              <SectionRow key={trade.id} isFirst={index === 0}>
                <View style={styles.line}>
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
              </SectionRow>
            ))}
          </Section>
        </ScrollView>
      )}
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
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.three,
  },
  edit: {
    fontSize: 16,
    fontWeight: '600',
    paddingHorizontal: Spacing.one,
  },
  content: {
    paddingHorizontal: Spacing.three + Spacing.one,
    paddingTop: Spacing.two,
    gap: Spacing.five,
  },
  line: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  grow: {
    flex: 1,
  },
  body: {
    fontSize: 15,
    lineHeight: 21,
  },
  strong: {
    fontSize: 15,
    fontWeight: '700',
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
  },
  value: {
    fontSize: 15,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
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
  steps: {
    marginTop: Spacing.two,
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
  pressed: {
    opacity: 0.6,
  },
  empty: {
    fontSize: 15,
    paddingVertical: Spacing.three,
  },
});
