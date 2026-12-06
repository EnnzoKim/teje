import { daysFromToday, daysUntil, formatDate } from '@/lib/date';
import type {
  Assumption,
  Event,
  EventKind,
  Id,
  ISODate,
  Position,
  Scrap,
  ScrapKind,
  Trade,
} from '@/types';

export type EventSuggestion = {
  id: Id;
  positionId: Id;
  title: string;
  date: ISODate;
  kind: EventKind;
  quote: string;
  source: string;
};

export type CheckPoint = {
  id: Id;
  assumptionId: Id;
  question: string;
  assumption: string;
};

export function suggestEvents(position: Position): EventSuggestion[] {
  return [
    {
      id: `${position.id}-earnings`,
      positionId: position.id,
      title: '분기 실적 발표',
      date: daysFromToday(24),
      kind: 'earnings',
      quote: `${position.ticker} will report quarterly results after market close.`,
      source: '보도자료',
    },
    {
      id: `${position.id}-meeting`,
      positionId: position.id,
      title: '연례 주주총회',
      date: daysFromToday(58),
      kind: 'other',
      quote: 'The annual meeting of shareholders will be held virtually.',
      source: '위임장 권유 신고서',
    },
  ];
}

export function checkPoints(eventId: Id, assumptions: Assumption[]): CheckPoint[] {
  return assumptions.map((assumption) => {
    const nextStage = assumption.stages[assumption.currentStage + 1];
    return {
      id: `${eventId}-${assumption.id}`,
      assumptionId: assumption.id,
      question: nextStage
        ? `'${nextStage}' 단계로 넘어갔는지`
        : '뒷받침하거나 반박하는 수치가 나오는지',
      assumption: assumption.content,
    };
  });
}

export type ScrapDraft = {
  summary: string;
  kind: ScrapKind;
  assumptionIds: Id[];
};

export function draftScrap(url: string, assumptions: Assumption[]): ScrapDraft {
  const official = /sec\.gov|investor|\/ir\b|ir\./i.test(url);
  return {
    summary: official
      ? '회사가 공시에서 일정과 수치를 밝혔다. (예시 요약)'
      : '글쓴이가 공개 자료를 근거로 전망을 내놓았다. 회사 확인은 없다. (예시 요약)',
    kind: official ? 'fact' : 'claim',
    assumptionIds: assumptions.slice(0, 1).map((assumption) => assumption.id),
  };
}

export type ChangeProposal = {
  id: Id;
  assumptionId: Id;
  title: string;
  assumption: string;
  evidence: string;
  patch: Partial<Assumption>;
};

export function proposeChanges(assumptions: Assumption[], scraps: Scrap[]): ChangeProposal[] {
  const proposals: ChangeProposal[] = [];
  for (const assumption of assumptions) {
    const linked = scraps.filter((scrap) => scrap.assumptionIds.includes(assumption.id));
    const fact = linked.find((scrap) => scrap.kind === 'fact');
    const claim = linked.find((scrap) => scrap.kind === 'claim');
    const nextStage = assumption.stages[assumption.currentStage + 1];
    if (fact && nextStage) {
      proposals.push({
        id: `stage-${assumption.id}-${assumption.currentStage + 1}`,
        assumptionId: assumption.id,
        title: `단계 · ${assumption.stages[assumption.currentStage]} → ${nextStage}`,
        assumption: assumption.content,
        evidence: fact.summary,
        patch: { currentStage: assumption.currentStage + 1 },
      });
    }
    if (claim && assumption.status === 'valid') {
      proposals.push({
        id: `status-${assumption.id}-caution`,
        assumptionId: assumption.id,
        title: '상태 · 유효 → 주의',
        assumption: assumption.content,
        evidence: claim.summary,
        patch: { status: 'caution' },
      });
    }
  }
  return proposals;
}

export type Rebuttal = {
  id: Id;
  claim: string;
  indicator: string;
  assumption: string;
};

export function redTeam(assumptions: Assumption[]): Rebuttal[] {
  return assumptions.slice(0, 2).map((assumption) => {
    const nextStage = assumption.stages[assumption.currentStage + 1];
    return {
      id: `red-${assumption.id}`,
      claim: assumption.deadline
        ? '기한 안에 확인되지 않을 수 있다'
        : '확인할 기한이 없어 틀려도 알 수 없다',
      indicator: nextStage ? `'${nextStage}' 단계 도달 여부` : '확인 기준과 기한 정하기',
      assumption: assumption.content,
    };
  });
}

export function qualityHint(assumption: string): string | null {
  const text = assumption.trim();
  if (text === '') return null;
  const hasTime = /\d|분기|반기|연말|올해|내년|개월|까지/.test(text);
  return hasTime ? null : '언제, 무엇으로 확인하나요?';
}

export function premortem(assumption: string): string[] {
  const text = assumption.trim();
  if (text === '') return [];
  return [`"${text}"가 12개월 안에 확인되지 않는다`, `"${text}"와 반대되는 회사 공시가 나온다`];
}

export type AskAnswer = {
  id: Id;
  ticker: string;
  text: string;
  source: string;
};

type DigestSource = { events: Event[]; scraps: Scrap[]; trades: Trade[] };

export function weeklyDigest({ events, scraps, trades }: DigestSource) {
  const withinLastWeek = (date: ISODate) => daysUntil(date) <= 0 && daysUntil(date) > -7;
  return [
    {
      label: '새 스크랩',
      value: `${scraps.filter((scrap) => withinLastWeek(scrap.savedAt)).length}`,
    },
    {
      label: '점검한 이벤트',
      value: `${events.filter((event) => event.check && withinLastWeek(event.check.checkedAt)).length}`,
    },
    { label: '매매', value: `${trades.filter((trade) => withinLastWeek(trade.date)).length}` },
  ];
}

export type AskQuestion = 'weak' | 'claims' | 'overdue';

export const ASK_QUESTIONS: { value: AskQuestion; label: string }[] = [
  { value: 'weak', label: '지금 가장 약한 가정은?' },
  { value: 'claims', label: '지난 석 달 확인 안 된 주장은?' },
  { value: 'overdue', label: '기한이 지난 것은?' },
];

type AskSource = {
  positions: Position[];
  theses: { id: Id; positionId: Id }[];
  assumptions: Assumption[];
  scraps: Scrap[];
};

export function askTeje(question: AskQuestion, source: AskSource): AskAnswer[] {
  const tickerByPositionId = new Map(source.positions.map((item) => [item.id, item.ticker]));
  const positionIdByThesisId = new Map(source.theses.map((item) => [item.id, item.positionId]));
  const tickerOf = (assumption: Assumption) =>
    tickerByPositionId.get(positionIdByThesisId.get(assumption.thesisId) ?? '') ?? '';

  if (question === 'weak') {
    return source.assumptions
      .filter((assumption) => assumption.status !== 'valid')
      .map((assumption) => ({
        id: assumption.id,
        ticker: tickerOf(assumption),
        text: assumption.content,
        source: `가정 · 상태 ${assumption.status === 'caution' ? '주의' : '깨짐'}`,
      }));
  }
  if (question === 'overdue') {
    return source.assumptions
      .filter(
        (assumption) =>
          assumption.deadline !== null &&
          daysUntil(assumption.deadline) < 0 &&
          assumption.currentStage < assumption.stages.length - 1,
      )
      .map((assumption) => ({
        id: assumption.id,
        ticker: tickerOf(assumption),
        text: assumption.content,
        source: `가정 · 기한 ${-daysUntil(assumption.deadline ?? '')}일 지남`,
      }));
  }
  return source.scraps
    .filter((scrap) => scrap.kind === 'claim' && daysUntil(scrap.savedAt) > -90)
    .map((scrap) => ({
      id: scrap.id,
      ticker: scrap.positionIds.map((item) => tickerByPositionId.get(item)).join(' · '),
      text: scrap.summary,
      source: `스크랩 · ${formatDate(scrap.savedAt)}`,
    }));
}
