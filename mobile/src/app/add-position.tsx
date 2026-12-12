import { Button } from '@coinbase/cds-mobile/buttons/Button';
import { ListCell } from '@coinbase/cds-mobile/cells/ListCell';
import { TextInput, type TextInputProps } from '@coinbase/cds-mobile/controls/TextInput';
import { Icon } from '@coinbase/cds-mobile/icons/Icon';
import { HStack } from '@coinbase/cds-mobile/layout/HStack';
import { VStack } from '@coinbase/cds-mobile/layout/VStack';
import { SegmentedTabs } from '@coinbase/cds-mobile/tabs/SegmentedTabs';
import { Text } from '@coinbase/cds-mobile/typography/Text';
import { ProgressBar } from '@coinbase/cds-mobile/visualizations/ProgressBar';
import { zodResolver } from '@hookform/resolvers/zod';
import { Stack, useRouter } from 'expo-router';
import { useHeaderHeight } from 'expo-router/react-navigation';
import { type ComponentProps, type ReactNode, useEffect, useRef, useState } from 'react';
import { type Control, Controller, useForm, useWatch } from 'react-hook-form';
import { Keyboard, ScrollView, StyleSheet, type TextInputInstance } from 'react-native';
import { KeyboardAvoidingView } from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ApiError, useCreatePosition } from '@/api/positions';
import type { Stock } from '@/api/stocks';
import { StockLogo } from '@/components/stock-logo';
import { StockSearchTray } from '@/components/stock-search';
import {
  positionFormSchema,
  type PositionFormInput,
  type PositionFormOutput,
  THESIS_MAX_LENGTH,
} from '@/lib/position-form';

type TextField = Exclude<keyof PositionFormInput, 'conviction' | 'quantity_later' | 'target_later'>;

const SERVER_FIELDS: (keyof PositionFormInput)[] = [
  'ticker',
  'thesis',
  'conviction',
  'quantity',
  'avg_cost',
  'target_weight',
  'tolerance',
];

const CONVICTION_TABS = [
  { id: 'low', label: '낮음' },
  { id: 'medium', label: '보통' },
  { id: 'high', label: '높음' },
] as const;

type FieldProps = Omit<TextInputProps, 'value' | 'onChangeText' | 'onBlur' | 'variant'> & {
  control: Control<PositionFormInput, unknown, PositionFormOutput>;
  name: TextField;
  format?: (value: string) => string;
  inputRef?: (node: TextInputInstance | null) => void;
};

function Field({ control, name, helperText, format, inputRef, ...input }: FieldProps) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <TextInput
          {...input}
          ref={inputRef as ComponentProps<typeof TextInput>['ref']}
          labelFont="label1"
          labelColor="fg"
          value={field.value}
          onChangeText={(value) => field.onChange(format ? format(value) : value)}
          onBlur={field.onBlur}
          variant={fieldState.error ? 'negative' : undefined}
          helperText={fieldState.error?.message ?? helperText}
        />
      )}
    />
  );
}

type StepPaneProps = { active: boolean; children: ReactNode };

function StepPane({ active, children }: StepPaneProps) {
  return (
    <VStack
      gap={2}
      collapsable={false}
      accessibilityElementsHidden={!active}
      importantForAccessibility={active ? 'auto' : 'no-hide-descendants'}
      style={active ? undefined : styles.hidden}>
      {children}
    </VStack>
  );
}

const styles = StyleSheet.create({
  hidden: { height: 0, overflow: 'hidden' },
  thesis: { minHeight: 120, maxHeight: 200, textAlignVertical: 'top' },
});

type Step = { title: string; fields: (keyof PositionFormInput)[] };

const STEPS: Step[] = [
  { title: '어떤 종목인가요?', fields: ['ticker'] },
  { title: '왜 이 종목인가요?', fields: ['thesis', 'conviction'] },
  { title: '얼마나 가지고 있나요?', fields: ['quantity', 'avg_cost'] },
  { title: '목표 비중을 정하세요', fields: ['target_weight', 'tolerance'] },
];

function stepOf(field: keyof PositionFormInput) {
  return STEPS.findIndex((step) => step.fields.includes(field));
}

function fieldsRejectedByServer(error: ApiError) {
  const detail = (error.body as { detail?: unknown } | undefined)?.detail;
  if (!Array.isArray(detail)) {
    return [];
  }
  const names = detail.map((item: { loc?: unknown[] }) => item.loc?.[1]);
  return SERVER_FIELDS.filter((field) => names.includes(field));
}

export default function AddPositionScreen() {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const router = useRouter();
  const createPosition = useCreatePosition();
  const [step, setStep] = useState(0);
  const [manualTicker, setManualTicker] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [selected, setSelected] = useState<Stock | null>(null);
  const afterSearch = useRef<(() => void) | null>(null);
  const [keyboardOpen, setKeyboardOpen] = useState(false);
  const firstInputs = useRef<(TextInputInstance | null)[]>([]);

  useEffect(() => {
    const input = step === 0 && !manualTicker ? null : firstInputs.current[step];
    if (input) {
      input.focus();
    } else {
      Keyboard.dismiss();
    }
  }, [step, manualTicker]);

  useEffect(() => {
    const show = Keyboard.addListener('keyboardWillShow', () => setKeyboardOpen(true));
    const hide = Keyboard.addListener('keyboardWillHide', () => setKeyboardOpen(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  const { control, handleSubmit, setError, setValue, clearErrors, trigger, formState } = useForm<
    PositionFormInput,
    unknown,
    PositionFormOutput
  >({
    resolver: zodResolver(positionFormSchema),
    defaultValues: {
      ticker: '',
      thesis: '',
      quantity_later: false,
      quantity: '',
      avg_cost: '',
      target_later: false,
      target_weight: '',
      tolerance: '',
    },
  });
  const current = STEPS[step];
  const ticker = useWatch({ control, name: 'ticker' }).trim().toUpperCase();
  const searching = step === 0 && !manualTicker;
  const isLast = step === STEPS.length - 1;

  function showSaveError(error: Error) {
    if (error instanceof ApiError && error.status === 409) {
      setError('ticker', { message: '이미 추가한 종목입니다' });
      setStep(stepOf('ticker'));
      return;
    }
    const rejected = error instanceof ApiError ? fieldsRejectedByServer(error) : [];
    if (rejected.length > 0) {
      rejected.forEach((field) =>
        setError(field, { message: '서버에서 받아들이지 않은 값입니다' }),
      );
      setStep(stepOf(rejected[0]));
      return;
    }
    setError('root', {
      message: '저장하지 못했습니다. 입력한 내용은 그대로 있으니 잠시 후 다시 시도하세요.',
    });
  }

  function save() {
    return handleSubmit(({ quantity_later, target_later, ...body }) => {
      if (createPosition.isPending) {
        return;
      }
      createPosition.mutate(body, { onSuccess: () => router.back(), onError: showSaveError });
    })();
  }

  async function selectStock(stock: Stock) {
    setSelected(stock);
    setValue('ticker', stock.ticker);
    const valid = await trigger('ticker');
    afterSearch.current = valid ? null : () => setManualTicker(true);
  }

  function finishSearch() {
    setSearchOpen(false);
    afterSearch.current?.();
    afterSearch.current = null;
  }

  async function next() {
    if (current.fields.includes('quantity')) {
      setValue('quantity_later', false);
    }
    if (current.fields.includes('target_weight')) {
      setValue('target_later', false);
    }
    if (isLast) {
      await save();
      return;
    }
    if (await trigger(current.fields)) {
      setStep(step + 1);
    }
  }

  function skipQuantity() {
    setValue('quantity_later', true);
    setValue('quantity', '');
    setValue('avg_cost', '');
    clearErrors(['quantity', 'avg_cost']);
    setStep(step + 1);
  }

  function skipTarget() {
    setValue('target_later', true);
    setValue('target_weight', '');
    setValue('tolerance', '');
    clearErrors(['target_weight', 'tolerance']);
    return save();
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
      <Stack.Screen options={{ title: '', headerBackVisible: false }} />
      {step > 0 && (
        <Stack.Toolbar placement="left">
          <Stack.Toolbar.Button
            icon="chevron.left"
            accessibilityLabel="이전 단계"
            disabled={createPosition.isPending}
            onPress={() => setStep(step - 1)}
          />
        </Stack.Toolbar>
      )}
      <Stack.Toolbar placement="right">
        <Stack.Toolbar.Button
          icon="xmark"
          accessibilityLabel="종목 추가 닫기"
          disabled={createPosition.isPending}
          onPress={() => router.back()}
        />
      </Stack.Toolbar>
      <VStack background="bg" flexGrow={1} style={{ paddingTop: headerHeight }}>
        <VStack paddingX={3} paddingTop={1}>
          <ProgressBar progress={(step + 1) / STEPS.length} />
        </VStack>
        <ScrollView
          style={{ flex: 1 }}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive">
          <VStack gap={4} padding={3}>
            <VStack gap={1}>
              {step > 0 && (
                <HStack gap={1} alignItems="center">
                  <StockLogo ticker={ticker} size={24} />
                  <Text font="headline">{ticker}</Text>
                </HStack>
              )}
              <Text font="title1" accessibilityRole="header">
                {current.title}
              </Text>
            </VStack>
            <VStack>
              <StepPane active={searching}>
                <>
                  {selected?.ticker === ticker && (
                    <ListCell
                      spacingVariant="condensed"
                      innerSpacing={{ paddingX: 0, marginX: 0 }}
                      outerSpacing={{ paddingX: 0 }}
                      media={<StockLogo ticker={selected.ticker} />}
                      title={selected.ticker}
                      description={selected.name}
                    />
                  )}
                  <Button
                    block
                    variant={ticker ? 'secondary' : 'primary'}
                    start={
                      <Icon
                        name="search"
                        size="s"
                        color={ticker ? 'fg' : 'fgInverse'}
                        paddingEnd={1}
                      />
                    }
                    onPress={() => setSearchOpen(true)}>
                    {ticker ? '다른 종목 검색' : '종목 검색'}
                  </Button>
                  {formState.errors.ticker && (
                    <Text font="label2" color="fgNegative">
                      {formState.errors.ticker.message}
                    </Text>
                  )}
                  <Text font="label1" color="fg" align="center" paddingTop={1}>
                    찾는 종목이 없나요?{' '}
                    <Text
                      font="label1"
                      color="fgMuted"
                      accessibilityRole="link"
                      onPress={() => setManualTicker(true)}>
                      직접 입력
                    </Text>
                  </Text>
                </>
              </StepPane>
              <StepPane active={step === 0 && manualTicker}>
                <Field
                  control={control}
                  name="ticker"
                  inputRef={(node) => {
                    firstInputs.current[0] = node;
                  }}
                  label="티커"
                  placeholder="NVDA"
                  format={(value) => value.toUpperCase()}
                  autoCapitalize="characters"
                  keyboardType="ascii-capable"
                  autoCorrect={false}
                />
                <Button compact transparent onPress={() => setManualTicker(false)}>
                  검색으로 찾기
                </Button>
              </StepPane>
              <StepPane active={step === 1}>
                <>
                  <Field
                    control={control}
                    name="thesis"
                    label="매수 이유 (선택)"
                    placeholder="한두 문장이면 충분해요"
                    multiline
                    maxLength={THESIS_MAX_LENGTH}
                    style={styles.thesis}
                  />
                  <Controller
                    control={control}
                    name="conviction"
                    render={({ field, fieldState }) => (
                      <VStack gap={1}>
                        <Text font="headline" accessibilityRole="header">
                          얼마나 확신하나요?
                        </Text>
                        <SegmentedTabs
                          accessibilityLabel="확신도"
                          equalWidth
                          tabs={[...CONVICTION_TABS]}
                          activeTab={CONVICTION_TABS.find((tab) => tab.id === field.value) ?? null}
                          onChange={(tab) => field.onChange(tab?.id)}
                        />
                        {fieldState.error && (
                          <Text font="label2" color="fgNegative">
                            {fieldState.error.message}
                          </Text>
                        )}
                      </VStack>
                    )}
                  />
                </>
              </StepPane>
              <StepPane active={step === 2}>
                <>
                  <Field
                    control={control}
                    name="quantity"
                    inputRef={(node) => {
                      firstInputs.current[2] = node;
                    }}
                    label="보유 수량"
                    suffix="주"
                    keyboardType="decimal-pad"
                  />
                  <Field
                    control={control}
                    name="avg_cost"
                    label="평균 단가"
                    start={
                      <Text font="body" color="fgMuted" paddingStart={2}>
                        $
                      </Text>
                    }
                    keyboardType="decimal-pad"
                  />
                  <Text
                    font="label1"
                    color="fgMuted"
                    align="center"
                    paddingTop={1}
                    accessibilityRole="link"
                    onPress={skipQuantity}>
                    수량은 나중에 입력할게요
                  </Text>
                </>
              </StepPane>
              <StepPane active={step === 3}>
                <>
                  <Field
                    control={control}
                    name="target_weight"
                    inputRef={(node) => {
                      firstInputs.current[3] = node;
                    }}
                    label="목표 비중"
                    suffix="%"
                    keyboardType="decimal-pad"
                  />
                  <Field
                    control={control}
                    name="tolerance"
                    label="허용 범위"
                    suffix="±%p"
                    keyboardType="decimal-pad"
                  />
                  <Text
                    font="label1"
                    color="fgMuted"
                    align="center"
                    paddingTop={1}
                    accessibilityRole="link"
                    onPress={skipTarget}>
                    목표 비중은 나중에 정할게요
                  </Text>
                </>
              </StepPane>
            </VStack>
            {formState.errors.root && (
              <Text color="fgNegative">{formState.errors.root.message}</Text>
            )}
          </VStack>
        </ScrollView>
        <VStack
          paddingX={3}
          paddingY={2}
          style={keyboardOpen ? undefined : { paddingBottom: insets.bottom }}>
          {!(searching && ticker === '') && (
            <Button block loading={createPosition.isPending} onPress={() => next()}>
              {isLast ? '저장' : '다음'}
            </Button>
          )}
        </VStack>
      </VStack>
      {searchOpen && <StockSearchTray onClose={finishSearch} onSelect={selectStock} />}
    </KeyboardAvoidingView>
  );
}
