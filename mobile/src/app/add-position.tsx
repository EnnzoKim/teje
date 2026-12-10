import { Button } from '@coinbase/cds-mobile/buttons/Button';
import { TextInput, type TextInputProps } from '@coinbase/cds-mobile/controls/TextInput';
import { IconButton } from '@coinbase/cds-mobile/buttons/IconButton';
import { Box } from '@coinbase/cds-mobile/layout/Box';
import { HStack } from '@coinbase/cds-mobile/layout/HStack';
import { VStack } from '@coinbase/cds-mobile/layout/VStack';
import { SegmentedTabs } from '@coinbase/cds-mobile/tabs/SegmentedTabs';
import { Text } from '@coinbase/cds-mobile/typography/Text';
import { ProgressBar } from '@coinbase/cds-mobile/visualizations/ProgressBar';
import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'expo-router';
import { type ComponentProps, type ReactNode, useEffect, useRef, useState } from 'react';
import { type Control, Controller, useForm } from 'react-hook-form';
import {
  Keyboard,
  KeyboardAvoidingView,
  ScrollView,
  StyleSheet,
  type TextInputInstance,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ApiError, useCreatePosition } from '@/api/positions';
import {
  positionFormSchema,
  type PositionFormInput,
  type PositionFormOutput,
} from '@/lib/position-form';

type TextField = Exclude<keyof PositionFormInput, 'conviction'>;

const TEXT_FIELDS: TextField[] = ['ticker', 'quantity', 'avg_cost', 'target_weight', 'tolerance'];

const CONVICTION_TABS = [
  { id: 'low', label: '낮음' },
  { id: 'medium', label: '보통' },
  { id: 'high', label: '높음' },
] as const;

type FieldProps = Omit<TextInputProps, 'value' | 'onChangeText' | 'onBlur' | 'variant'> & {
  control: Control<PositionFormInput, unknown, PositionFormOutput>;
  name: TextField;
  inputRef?: (node: TextInputInstance | null) => void;
};

function Field({ control, name, helperText, inputRef, ...input }: FieldProps) {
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
          onChangeText={field.onChange}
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
});

type Step = { title: string; fields: (keyof PositionFormInput)[] };

const STEPS: Step[] = [
  { title: '어떤 종목인가요?', fields: ['ticker'] },
  {
    title: '얼마나 가지고 있나요?',
    fields: ['quantity', 'avg_cost'],
  },
  {
    title: '목표 비중을 정하세요',
    fields: ['target_weight', 'tolerance'],
  },
  {
    title: '얼마나 확신하나요?',
    fields: ['conviction'],
  },
];

function stepOf(field: keyof PositionFormInput) {
  return STEPS.findIndex((step) => step.fields.includes(field));
}

function fieldsRejectedByServer(error: ApiError): TextField[] {
  const detail = (error.body as { detail?: unknown } | undefined)?.detail;
  if (!Array.isArray(detail)) {
    return [];
  }
  const names = detail.map((item: { loc?: unknown[] }) => item.loc?.[1]);
  return TEXT_FIELDS.filter((field) => names.includes(field));
}

export default function AddPositionScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const createPosition = useCreatePosition();
  const [step, setStep] = useState(0);
  const [keyboardOpen, setKeyboardOpen] = useState(false);
  const firstInputs = useRef<(TextInputInstance | null)[]>([]);

  useEffect(() => {
    const input = firstInputs.current[step];
    if (input) {
      input.focus();
    } else {
      Keyboard.dismiss();
    }
  }, [step]);

  useEffect(() => {
    const show = Keyboard.addListener('keyboardWillShow', () => setKeyboardOpen(true));
    const hide = Keyboard.addListener('keyboardWillHide', () => setKeyboardOpen(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  const { control, handleSubmit, setError, trigger, formState } = useForm<
    PositionFormInput,
    unknown,
    PositionFormOutput
  >({
    resolver: zodResolver(positionFormSchema),
    defaultValues: { ticker: '', quantity: '', avg_cost: '', target_weight: '', tolerance: '' },
  });
  const current = STEPS[step];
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
    return handleSubmit((values) => {
      if (createPosition.isPending) {
        return;
      }
      createPosition.mutate(values, { onSuccess: () => router.back(), onError: showSaveError });
    })();
  }

  async function next() {
    if (isLast) {
      await save();
      return;
    }
    if (await trigger(current.fields)) {
      setStep(step + 1);
    }
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
      <VStack background="bg" flexGrow={1} style={{ paddingTop: insets.top }}>
        <HStack alignItems="center" justifyContent="space-between" paddingX={2} paddingTop={1}>
          <Box pointerEvents={step === 0 ? 'none' : 'auto'} style={{ opacity: step === 0 ? 0 : 1 }}>
            <IconButton
              name="backArrow"
              transparent
              accessibilityLabel="이전 단계"
              accessibilityElementsHidden={step === 0}
              disabled={createPosition.isPending}
              onPress={() => setStep(step - 1)}
            />
          </Box>
          <IconButton
            name="close"
            transparent
            accessibilityLabel="종목 추가 닫기"
            disabled={createPosition.isPending}
            onPress={() => router.back()}
          />
        </HStack>
        <VStack paddingX={3} paddingTop={1}>
          <ProgressBar progress={(step + 1) / STEPS.length} />
        </VStack>
        <ScrollView
          style={{ flex: 1 }}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive">
          <VStack gap={4} padding={3}>
            <VStack gap={1}>
              <Text font="title1" accessibilityRole="header">
                {current.title}
              </Text>
            </VStack>
            <VStack>
              <StepPane active={step === 0}>
                <Field
                  control={control}
                  name="ticker"
                  inputRef={(node) => {
                    firstInputs.current[0] = node;
                  }}
                  label="티커"
                  placeholder="예: IREN"
                  autoCapitalize="characters"
                  keyboardType="ascii-capable"
                  autoCorrect={false}
                />
              </StepPane>
              <StepPane active={step === 1}>
                <>
                  <Field
                    control={control}
                    name="quantity"
                    inputRef={(node) => {
                      firstInputs.current[1] = node;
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
                </>
              </StepPane>
              <StepPane active={step === 2}>
                <>
                  <Field
                    control={control}
                    name="target_weight"
                    inputRef={(node) => {
                      firstInputs.current[2] = node;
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
                </>
              </StepPane>
              <StepPane active={step === 3}>
                <Controller
                  control={control}
                  name="conviction"
                  render={({ field, fieldState }) => (
                    <VStack gap={1}>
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
          <Button block loading={createPosition.isPending} onPress={() => next()}>
            {isLast ? '저장' : '다음'}
          </Button>
        </VStack>
      </VStack>
    </KeyboardAvoidingView>
  );
}
