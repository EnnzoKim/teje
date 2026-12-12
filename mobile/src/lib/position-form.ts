import { z } from 'zod';

const required = (message: string) => z.string().trim().min(1, message);

export const THESIS_MAX_LENGTH = 2000;
export const CONVICTIONS = ['low', 'medium', 'high'] as const;

export const positionFormSchema = z.object({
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

export type PositionFormInput = z.input<typeof positionFormSchema>;
export type PositionFormOutput = z.output<typeof positionFormSchema>;
