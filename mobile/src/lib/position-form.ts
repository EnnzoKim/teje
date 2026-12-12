import { z } from 'zod';

function decimal(wholeDigits: number, decimalPlaces: number) {
  return new RegExp(`^\\d{1,${wholeDigits}}(\\.\\d{1,${decimalPlaces}})?$`);
}

function isAboveZero(value: string) {
  return /[1-9]/.test(value);
}

function isAtMost100(value: string) {
  const [whole, fraction = ''] = value.split('.');
  const digits = whole.replace(/^0+/, '');
  return digits.length < 3 || (digits === '100' && !/[1-9]/.test(fraction));
}

const required = (message: string) => z.string().trim().min(1, message);

export const THESIS_MAX_LENGTH = 2000;
export const CONVICTIONS = ['low', 'medium', 'high'] as const;

const base = z.object({
  ticker: required('티커를 입력해 주세요. 예: NVDA')
    .max(16, '티커가 너무 깁니다. 16자 이내로 입력해 주세요')
    .regex(
      /^[A-Za-z0-9.-]+$/,
      '티커는 영문, 숫자, 마침표(.), 하이픈(-)으로 입력해 주세요. 예: BRK.B',
    )
    .transform((value) => value.toUpperCase()),
  thesis: z
    .string()
    .trim()
    .max(THESIS_MAX_LENGTH, '2,000자 이내로 써 주세요')
    .transform((value) => value || null),
  conviction: z.enum(CONVICTIONS, { error: '확신도를 선택하세요' }),
});

const zero = z.string().transform(() => '0');
const empty = z.string().transform(() => null);

const holding = z.discriminatedUnion('quantity_later', [
  z.object({
    quantity_later: z.literal(false),
    quantity: required('보유 수량을 입력하세요')
      .regex(decimal(12, 8), '숫자로 입력하세요 (정수 12자리, 소수 8자리까지)')
      .refine(isAboveZero, '0보다 커야 합니다'),
    avg_cost: required('평균 단가를 입력하세요')
      .regex(decimal(14, 6), '숫자로 입력하세요 (정수 14자리, 소수 6자리까지)')
      .refine(isAboveZero, '0보다 커야 합니다'),
  }),
  z.object({
    quantity_later: z.literal(true),
    quantity: zero,
    avg_cost: zero,
  }),
]);

const target = z.discriminatedUnion('target_later', [
  z.object({
    target_later: z.literal(false),
    target_weight: required('목표 비중을 입력하세요')
      .regex(decimal(3, 2), '숫자로 입력하세요 (소수 2자리까지)')
      .refine(isAboveZero, '0보다 커야 합니다')
      .refine(isAtMost100, '100 이하로 입력하세요'),
    tolerance: required('허용 범위를 입력하세요')
      .regex(decimal(3, 2), '숫자로 입력하세요 (소수 2자리까지)')
      .refine(isAtMost100, '100 이하로 입력하세요'),
  }),
  z.object({
    target_later: z.literal(true),
    target_weight: empty,
    tolerance: empty,
  }),
]);

export const positionFormSchema = base.and(holding).and(target);

export type PositionFormInput = z.input<typeof positionFormSchema>;
export type PositionFormOutput = z.output<typeof positionFormSchema>;
