import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BackButton } from '@/components/back-button';
import { Field, PrimaryButton, Segmented } from '@/components/form';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { today } from '@/lib/date';
import { usePortfolioStore } from '@/store/portfolio';
import type { Conviction } from '@/types';

const CONVICTION_OPTIONS: { value: Conviction; label: string }[] = [
  { value: 'low', label: '낮음' },
  { value: 'medium', label: '보통' },
  { value: 'high', label: '높음' },
];

function toText(value: number | null): string {
  return value === null ? '' : String(value);
}

function toOptionalNumber(value: string): number | null {
  return value.trim() === '' ? null : Number(value.replace(/,/g, ''));
}

function isEmptyOrPositive(value: string): boolean {
  const parsed = toOptionalNumber(value);
  return parsed === null || parsed > 0;
}

export default function EditPositionScreen() {
  const theme = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();

  const position = usePortfolioStore((state) => state.positions.find((item) => item.id === id));
  const thesis = usePortfolioStore((state) => state.theses.find((item) => item.positionId === id));
  const updatePosition = usePortfolioStore((state) => state.updatePosition);
  const updateThesis = usePortfolioStore((state) => state.updateThesis);

  const [reason, setReason] = useState(thesis?.reason ?? '');
  const [breakConditions, setBreakConditions] = useState(
    (thesis?.breakConditions ?? []).join('\n'),
  );
  const [quantity, setQuantity] = useState(toText(position?.quantity ?? null));
  const [averageCost, setAverageCost] = useState(toText(position?.averageCost ?? null));
  const [currentPrice, setCurrentPrice] = useState(toText(position?.currentPrice ?? null));
  const [targetWeight, setTargetWeight] = useState(toText(position?.targetWeight ?? null));
  const [tolerance, setTolerance] = useState(toText(position?.tolerance ?? 5));
  const [conviction, setConviction] = useState<Conviction>(position?.conviction ?? 'medium');

  const ready =
    reason.trim() !== '' &&
    isEmptyOrPositive(quantity) &&
    isEmptyOrPositive(averageCost) &&
    isEmptyOrPositive(currentPrice) &&
    isEmptyOrPositive(targetWeight) &&
    (toOptionalNumber(targetWeight) ?? 0) <= 100 &&
    (toOptionalNumber(tolerance) ?? 0) >= 0;

  function save() {
    if (!position) return;
    const price = toOptionalNumber(currentPrice);
    const target = toOptionalNumber(targetWeight);
    updatePosition(position.id, {
      quantity: toOptionalNumber(quantity),
      averageCost: toOptionalNumber(averageCost),
      currentPrice: price,
      priceUpdatedAt: price === position.currentPrice ? position.priceUpdatedAt : today(),
      targetWeight: target,
      tolerance: target === null ? null : toOptionalNumber(tolerance),
      conviction,
    });
    updateThesis(position.id, {
      reason: reason.trim(),
      breakConditions: breakConditions
        .split('\n')
        .map((line) => line.trim())
        .filter((line) => line !== ''),
    });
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
        <Text style={[styles.title, { color: theme.text }]}>{position?.ticker}</Text>

        <Field label="매수 이유" value={reason} onChangeText={setReason} multiline />
        <Field
          label="깨지는 조건"
          placeholder="한 줄에 하나씩"
          value={breakConditions}
          onChangeText={setBreakConditions}
          multiline
        />
        <Segmented
          label="확신도"
          options={CONVICTION_OPTIONS}
          value={conviction}
          onChange={setConviction}
        />
        <View style={styles.fieldRow}>
          <Field
            label="보유 수량"
            value={quantity}
            onChangeText={setQuantity}
            keyboardType="decimal-pad"
          />
          <Field
            label="평균 단가 ($)"
            value={averageCost}
            onChangeText={setAverageCost}
            keyboardType="decimal-pad"
          />
        </View>
        <Field
          label="현재가 ($)"
          value={currentPrice}
          onChangeText={setCurrentPrice}
          keyboardType="decimal-pad"
        />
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
});
