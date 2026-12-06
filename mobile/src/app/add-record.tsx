import { useLocalSearchParams, useRouter } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BackButton } from '@/components/back-button';
import { Choices, Field, PrimaryButton, Segmented } from '@/components/form';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { daysFromToday } from '@/lib/date';
import { currentWeight, formatWeight, isOutOfRange } from '@/lib/portfolio';
import { draftScrap } from '@/mock/ai';
import { usePortfolioStore } from '@/store/portfolio';
import type { EventKind, Id, ScrapKind, TradeReasonKind, TradeSide } from '@/types';

type RecordKind = 'scrap' | 'trade' | 'event';

const TITLES: Record<RecordKind, string> = {
  scrap: '스크랩',
  trade: '매매',
  event: '이벤트',
};

const SCRAP_KIND_OPTIONS: { value: ScrapKind; label: string }[] = [
  { value: 'fact', label: '사실' },
  { value: 'claim', label: '주장' },
];

const TRADE_SIDE_OPTIONS: { value: TradeSide; label: string }[] = [
  { value: 'buy', label: '매수' },
  { value: 'sell', label: '매도' },
];

const REASON_KIND_OPTIONS: { value: TradeReasonKind; label: string }[] = [
  { value: 'thesis', label: '테제 변화' },
  { value: 'price', label: '가격 움직임' },
  { value: 'opinion', label: '외부 의견' },
  { value: 'emotion', label: '감정' },
];

const EVENT_KIND_OPTIONS: { value: EventKind; label: string }[] = [
  { value: 'earnings', label: '실적' },
  { value: 'deadline', label: '기한' },
  { value: 'other', label: '기타' },
];

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function toNumber(value: string): number {
  return Number(value.replace(/,/g, ''));
}

function toRecordKind(value: string | undefined): RecordKind {
  return value === 'trade' || value === 'event' ? value : 'scrap';
}

export default function AddRecordScreen() {
  const theme = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ kind?: string; positionId?: string }>();
  const recordKind = toRecordKind(params.kind);
  const single = recordKind !== 'scrap';

  const positions = usePortfolioStore((state) => state.positions);
  const theses = usePortfolioStore((state) => state.theses);
  const allAssumptions = usePortfolioStore((state) => state.assumptions);
  const addScrap = usePortfolioStore((state) => state.addScrap);
  const addTrade = usePortfolioStore((state) => state.addTrade);
  const addEvent = usePortfolioStore((state) => state.addEvent);

  const [positionIds, setPositionIds] = useState<Id[]>(
    params.positionId ? [params.positionId] : positions.length === 1 ? [positions[0].id] : [],
  );
  const [assumptionIds, setAssumptionIds] = useState<Id[]>([]);
  const [url, setUrl] = useState('');
  const [summary, setSummary] = useState('');
  const [scrapKind, setScrapKind] = useState<ScrapKind>('fact');
  const [side, setSide] = useState<TradeSide>('buy');
  const [quantity, setQuantity] = useState('');
  const [price, setPrice] = useState('');
  const [reason, setReason] = useState('');
  const [reasonKind, setReasonKind] = useState<TradeReasonKind | null>(null);
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(daysFromToday(7));
  const [eventKind, setEventKind] = useState<EventKind>('earnings');

  const tickerById = new Map(positions.map((position) => [position.id, position.ticker]));
  const positionIdByThesisId = new Map(theses.map((thesis) => [thesis.id, thesis.positionId]));
  const assumptions = allAssumptions.filter((item) =>
    positionIds.includes(positionIdByThesisId.get(item.thesisId) ?? ''),
  );
  const position = positions.find((item) => item.id === positionIds[0]);
  const weightNotice =
    recordKind === 'trade' &&
    position &&
    position.targetWeight !== null &&
    position.tolerance !== null &&
    isOutOfRange(position, positions)
      ? `현재 비중 ${formatWeight(currentWeight(position, positions))} · 내가 정한 범위 ${position.targetWeight}% ±${position.tolerance}`
      : null;

  const hasPosition = single ? positionIds.length === 1 : positionIds.length > 0;
  const ready =
    hasPosition &&
    (recordKind === 'trade'
      ? toNumber(quantity) > 0 && toNumber(price) > 0 && reason.trim() !== '' && reasonKind !== null
      : recordKind === 'event'
        ? title.trim() !== '' && DATE_PATTERN.test(date)
        : summary.trim() !== '');

  function togglePosition(id: Id) {
    if (single) {
      setPositionIds([id]);
      return;
    }
    const next = positionIds.includes(id)
      ? positionIds.filter((item) => item !== id)
      : [...positionIds, id];
    setPositionIds(next);
    setAssumptionIds(
      assumptionIds.filter((assumptionId) => {
        const assumption = allAssumptions.find((item) => item.id === assumptionId);
        return next.includes(positionIdByThesisId.get(assumption?.thesisId ?? '') ?? '');
      }),
    );
  }

  function toggleAssumption(id: Id) {
    setAssumptionIds(
      assumptionIds.includes(id)
        ? assumptionIds.filter((item) => item !== id)
        : [...assumptionIds, id],
    );
  }

  function fillFromLink() {
    const draft = draftScrap(url, assumptions);
    setSummary(draft.summary);
    setScrapKind(draft.kind);
    setAssumptionIds(draft.assumptionIds);
  }

  function save() {
    if (!ready) return;
    if (recordKind === 'trade') {
      addTrade({
        positionId: positionIds[0],
        side,
        quantity: toNumber(quantity),
        price: toNumber(price),
        reason: reason.trim(),
        reasonKind,
      });
    } else if (recordKind === 'event') {
      addEvent({
        positionId: positionIds[0],
        assumptionId: assumptionIds[0] ?? null,
        title: title.trim(),
        date,
        kind: eventKind,
      });
    } else {
      addScrap({
        positionIds,
        assumptionIds,
        url: url.trim(),
        title: summary.trim(),
        summary: summary.trim(),
        kind: scrapKind,
      });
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
        <Text style={[styles.title, { color: theme.text }]}>{TITLES[recordKind]}</Text>

        <Choices
          label="종목"
          options={positions.map((item) => ({ value: item.id, label: item.ticker }))}
          selected={positionIds}
          onToggle={togglePosition}
        />

        {recordKind === 'trade' && (
          <>
            <Segmented label="구분" options={TRADE_SIDE_OPTIONS} value={side} onChange={setSide} />
            <View style={styles.fieldRow}>
              <Field
                label="수량"
                value={quantity}
                onChangeText={setQuantity}
                keyboardType="decimal-pad"
              />
              <Field
                label="가격 ($)"
                value={price}
                onChangeText={setPrice}
                keyboardType="decimal-pad"
              />
            </View>
            <Choices
              label="무엇 때문인가요?"
              options={REASON_KIND_OPTIONS}
              selected={reasonKind ? [reasonKind] : []}
              onToggle={setReasonKind}
            />
            <Field
              label="이유"
              placeholder="왜 지금인가요?"
              value={reason}
              onChangeText={setReason}
              multiline
            />
            {weightNotice && (
              <View style={[styles.notice, { backgroundColor: theme.backgroundElement }]}>
                <SymbolView
                  name={{ ios: 'sparkles', android: 'auto_awesome', web: 'auto_awesome' }}
                  size={14}
                  tintColor={theme.textTertiary}
                />
                <Text style={[styles.noticeText, { color: theme.caution }]}>{weightNotice}</Text>
              </View>
            )}
          </>
        )}

        {recordKind === 'event' && (
          <>
            <Field label="제목" value={title} onChangeText={setTitle} />
            <Field
              label="날짜"
              placeholder="2027-01-15"
              value={date}
              onChangeText={setDate}
              keyboardType="numbers-and-punctuation"
            />
            <Segmented
              label="종류"
              options={EVENT_KIND_OPTIONS}
              value={eventKind}
              onChange={setEventKind}
            />
          </>
        )}

        {recordKind === 'scrap' && (
          <>
            <Field
              label="링크"
              placeholder="https://"
              value={url}
              onChangeText={setUrl}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="url"
            />
            {url.trim() !== '' && (
              <Pressable
                onPress={fillFromLink}
                style={({ pressed }) => [
                  styles.notice,
                  { backgroundColor: theme.backgroundElement },
                  pressed && styles.pressed,
                ]}>
                <SymbolView
                  name={{ ios: 'sparkles', android: 'auto_awesome', web: 'auto_awesome' }}
                  size={14}
                  tintColor={theme.text}
                />
                <Text style={[styles.noticeText, { color: theme.text }]}>링크로 채우기</Text>
              </Pressable>
            )}
            <Field
              label="요약"
              placeholder="무슨 내용인가요?"
              value={summary}
              onChangeText={setSummary}
              multiline
            />
            <Segmented
              label="구분"
              options={SCRAP_KIND_OPTIONS}
              value={scrapKind}
              onChange={setScrapKind}
            />
          </>
        )}

        {recordKind !== 'trade' && assumptions.length > 0 && (
          <Choices
            label="관련 가정"
            options={assumptions.map((item) => ({
              value: item.id,
              label:
                positionIds.length > 1
                  ? `${tickerById.get(positionIdByThesisId.get(item.thesisId) ?? '')} · ${item.content}`
                  : item.content,
            }))}
            selected={assumptionIds}
            onToggle={recordKind === 'event' ? (id) => setAssumptionIds([id]) : toggleAssumption}
          />
        )}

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
  fieldRow: {
    flexDirection: 'row',
    gap: Spacing.two + Spacing.one,
  },
  notice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.three - Spacing.half,
    paddingVertical: Spacing.two + Spacing.one,
    borderRadius: Spacing.two + Spacing.one,
  },
  noticeText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
  },
  pressed: {
    opacity: 0.6,
  },
});
