import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BackButton } from '@/components/back-button';
import { Choices, Field, PrimaryButton, Segmented } from '@/components/form';
import { TickerLogo } from '@/components/ticker-logo';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { formatPrice, priceQuery } from '@/lib/prices';
import { premortem, qualityHint } from '@/mock/ai';
import { fetchTickers, searchTickers, type Ticker } from '@/lib/tickers';
import { usePortfolioStore } from '@/store/portfolio';
import type { Conviction } from '@/types';

const SEARCH_RESULT_LIMIT = 20;
const STEP_COUNT = 3;

const CONVICTION_OPTIONS: { value: Conviction; label: string }[] = [
  { value: 'low', label: '낮음' },
  { value: 'medium', label: '보통' },
  { value: 'high', label: '높음' },
];

function toNumber(value: string): number {
  return Number(value.replace(/,/g, ''));
}

function toOptionalNumber(value: string): number | null {
  return value.trim() === '' ? null : toNumber(value);
}

function isEmptyOrPositive(value: string): boolean {
  return value.trim() === '' || toNumber(value) > 0;
}

export default function AddPositionScreen() {
  const theme = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const addPosition = usePortfolioStore((state) => state.addPosition);

  const [step, setStep] = useState(0);
  const [selected, setSelected] = useState<Ticker | null>(null);
  const [reason, setReason] = useState('');
  const [assumption, setAssumption] = useState('');
  const [quantity, setQuantity] = useState('');
  const [averageCost, setAverageCost] = useState('');
  const [saving, setSaving] = useState(false);
  const [breakConditions, setBreakConditions] = useState<string[]>([]);
  const hint = qualityHint(assumption);
  const candidates = premortem(assumption);

  function toggleBreakCondition(value: string) {
    setBreakConditions(
      breakConditions.includes(value)
        ? breakConditions.filter((item) => item !== value)
        : [...breakConditions, value],
    );
  }
  const queryClient = useQueryClient();
  const price = useQuery({ ...priceQuery(selected?.ticker ?? ''), enabled: selected !== null });
  const [targetWeight, setTargetWeight] = useState('');
  const [tolerance, setTolerance] = useState('5');
  const [conviction, setConviction] = useState<Conviction>('medium');

  const thesisReady = reason.trim() !== '' && assumption.trim() !== '';
  const numbersValid =
    isEmptyOrPositive(quantity) &&
    isEmptyOrPositive(averageCost) &&
    isEmptyOrPositive(targetWeight) &&
    (toOptionalNumber(targetWeight) ?? 0) <= 100 &&
    (toOptionalNumber(tolerance) ?? 0) >= 0;

  function selectTicker(ticker: Ticker) {
    setSelected(ticker);
    setStep(1);
  }

  async function save() {
    if (!selected || saving) return;
    setSaving(true);
    const currentPrice = await queryClient
      .ensureQueryData(priceQuery(selected.ticker))
      .catch(() => null);
    addPosition({
      ticker: selected.ticker,
      name: selected.name,
      reason: reason.trim(),
      assumption: assumption.trim(),
      quantity: toOptionalNumber(quantity),
      averageCost: toOptionalNumber(averageCost),
      currentPrice,
      targetWeight: toOptionalNumber(targetWeight),
      tolerance: toOptionalNumber(targetWeight) === null ? null : toOptionalNumber(tolerance),
      conviction,
      breakConditions: breakConditions.filter((item) => candidates.includes(item)),
    });
    router.back();
  }

  function goBack() {
    if (step > 0) {
      setStep(step - 1);
    } else {
      router.back();
    }
  }

  return (
    <View style={[styles.screen, { backgroundColor: theme.background, paddingTop: insets.top }]}>
      <View style={styles.topBar}>
        <BackButton onPress={goBack} />
        <Text style={[styles.stepCount, { color: theme.textTertiary }]}>
          {`${step + 1} / ${STEP_COUNT}`}
        </Text>
      </View>

      <ScrollView
        key={step}
        contentContainerStyle={styles.content}
        contentInsetAdjustmentBehavior="never"
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets>
        {step === 0 && <SearchStep onSelect={selectTicker} />}

        {step > 0 && selected && (
          <View style={styles.selected}>
            <TickerLogo ticker={selected.ticker} size={40} />
            <Text style={[styles.selectedTicker, { color: theme.text }]}>{selected.ticker}</Text>
            <Text numberOfLines={1} style={[styles.selectedName, { color: theme.textSecondary }]}>
              {selected.name}
            </Text>
          </View>
        )}

        {step === 1 && (
          <>
            <Field
              label="매수 이유"
              placeholder="왜 샀나요?"
              value={reason}
              onChangeText={setReason}
              multiline
              autoFocus
            />
            <Field
              label="핵심 가정"
              placeholder="무엇이 맞아야 하나요?"
              value={assumption}
              onChangeText={setAssumption}
              multiline
            />
            {hint && (
              <View style={styles.hint}>
                <SymbolView
                  name={{ ios: 'sparkles', android: 'auto_awesome', web: 'auto_awesome' }}
                  size={13}
                  tintColor={theme.textTertiary}
                />
                <Text style={[styles.hintText, { color: theme.textSecondary }]}>{hint}</Text>
              </View>
            )}
            {candidates.length > 0 && (
              <Choices
                label="깨지는 조건"
                ai
                options={candidates.map((item) => ({ value: item, label: item }))}
                selected={breakConditions.filter((item) => candidates.includes(item))}
                onToggle={toggleBreakCondition}
              />
            )}
            <Segmented
              label="확신도"
              options={CONVICTION_OPTIONS}
              value={conviction}
              onChange={setConviction}
            />
            <PrimaryButton label="저장" disabled={!thesisReady || saving} onPress={save} />
            <Pressable
              disabled={!thesisReady}
              onPress={() => setStep(2)}
              hitSlop={Spacing.two}
              style={styles.secondary}>
              <Text
                style={[
                  styles.secondaryLabel,
                  { color: thesisReady ? theme.textSecondary : theme.textTertiary },
                ]}>
                수량·비중도 입력
              </Text>
            </Pressable>
          </>
        )}

        {step === 2 && (
          <>
            <View style={styles.fieldRow}>
              <Field
                label="보유 수량"
                value={quantity}
                onChangeText={setQuantity}
                keyboardType="decimal-pad"
                autoFocus
              />
              <Field
                label="평균 단가 ($)"
                value={averageCost}
                onChangeText={setAverageCost}
                keyboardType="decimal-pad"
              />
            </View>
            <View style={styles.priceRow}>
              <Text style={[styles.label, { color: theme.textSecondary }]}>현재가</Text>
              <Text style={[styles.priceValue, { color: theme.text }]}>
                {price.data !== undefined ? formatPrice(price.data) : price.isError ? '–' : '…'}
              </Text>
            </View>
            <View style={styles.fieldRow}>
              <Field
                label="목표 비중 (%)"
                value={targetWeight}
                onChangeText={setTargetWeight}
                keyboardType="decimal-pad"
              />
              <Field
                label="허용 범위 (±%p)"
                value={tolerance}
                onChangeText={setTolerance}
                keyboardType="decimal-pad"
              />
            </View>

            <PrimaryButton label="저장" disabled={!numbersValid || saving} onPress={save} />
          </>
        )}
      </ScrollView>
    </View>
  );
}

function SearchStep({ onSelect }: { onSelect: (ticker: Ticker) => void }) {
  const theme = useTheme();
  const [query, setQuery] = useState('');
  const heldTickers = usePortfolioStore((state) => state.positions).map(
    (position) => position.ticker,
  );
  const tickers = useQuery({
    queryKey: ['tickers'],
    queryFn: fetchTickers,
    staleTime: Infinity,
  });

  const results = tickers.data ? searchTickers(tickers.data, query, SEARCH_RESULT_LIMIT) : [];

  return (
    <>
      <TextInput
        value={query}
        onChangeText={setQuery}
        placeholder="티커 또는 회사명"
        placeholderTextColor={theme.textTertiary}
        autoFocus
        autoCapitalize="characters"
        keyboardType="ascii-capable"
        autoCorrect={false}
        returnKeyType="search"
        style={[
          styles.input,
          {
            color: theme.text,
            backgroundColor: theme.backgroundElement,
            borderColor: theme.border,
          },
        ]}
      />

      {tickers.isPending && <ActivityIndicator color={theme.textSecondary} />}

      {tickers.isError && (
        <View style={styles.notice}>
          <Text style={[styles.noticeText, { color: theme.textSecondary }]}>
            종목 목록을 불러오지 못했습니다
          </Text>
          <Pressable onPress={() => tickers.refetch()} hitSlop={Spacing.two}>
            <Text style={[styles.retry, { color: theme.primary }]}>다시 시도</Text>
          </Pressable>
        </View>
      )}

      {tickers.isSuccess && query.trim() !== '' && results.length === 0 && (
        <Text style={[styles.noticeText, styles.notice, { color: theme.textSecondary }]}>
          결과 없음
        </Text>
      )}

      <View>
        {results.map((item, index) => {
          const held = heldTickers.includes(item.ticker);
          return (
            <Pressable
              key={`${item.cik}-${item.ticker}`}
              disabled={held}
              onPress={() => onSelect(item)}
              style={({ pressed }) => [
                styles.result,
                index > 0 && {
                  borderTopWidth: StyleSheet.hairlineWidth,
                  borderTopColor: theme.border,
                },
                pressed && styles.pressed,
              ]}>
              <TickerLogo ticker={item.ticker} />
              <Text
                style={[styles.resultTicker, { color: held ? theme.textTertiary : theme.text }]}>
                {item.ticker}
              </Text>
              <Text numberOfLines={1} style={[styles.resultName, { color: theme.textSecondary }]}>
                {item.name}
              </Text>
              {held && <Text style={[styles.held, { color: theme.textTertiary }]}>보유 중</Text>}
            </Pressable>
          );
        })}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 52,
    paddingHorizontal: Spacing.three,
  },
  content: {
    paddingHorizontal: Spacing.three + Spacing.one,
    paddingTop: Spacing.two,
    paddingBottom: Spacing.five,
    gap: Spacing.three + Spacing.one,
  },
  stepCount: {
    fontSize: 13,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  selected: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two + Spacing.half,
  },
  selectedTicker: {
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  selectedName: {
    flex: 1,
    fontSize: 15,
  },
  fieldRow: {
    flexDirection: 'row',
    gap: Spacing.two + Spacing.one,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    paddingHorizontal: Spacing.half,
  },
  input: {
    fontSize: 17,
    paddingHorizontal: Spacing.three - Spacing.half,
    paddingVertical: Spacing.two + Spacing.one,
    borderRadius: Spacing.two + Spacing.one,
    borderWidth: StyleSheet.hairlineWidth,
  },
  pressed: {
    opacity: 0.6,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  priceValue: {
    fontSize: 17,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  hint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two - Spacing.half,
    paddingHorizontal: Spacing.half,
    marginTop: -Spacing.two,
  },
  hintText: {
    fontSize: 13,
    fontWeight: '600',
  },
  secondary: {
    alignSelf: 'center',
  },
  secondaryLabel: {
    fontSize: 15,
    fontWeight: '600',
  },
  notice: {
    alignItems: 'center',
    gap: Spacing.two,
    paddingVertical: Spacing.three,
  },
  noticeText: {
    fontSize: 15,
    textAlign: 'center',
  },
  retry: {
    fontSize: 15,
    fontWeight: '700',
  },
  result: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two + Spacing.one,
    paddingVertical: Spacing.two + Spacing.one,
  },
  resultTicker: {
    width: 72,
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  resultName: {
    flex: 1,
    fontSize: 15,
  },
  held: {
    fontSize: 13,
    fontWeight: '600',
  },
});
