import { daysUntil } from '@/lib/date';
import { currentWeight, formatWeight, isOutOfRange } from '@/lib/portfolio';
import type { Assumption, Event, Id, Position, Thesis } from '@/types';

export const STALE_THESIS_DAYS = 90;

export type ReviewKind = 'event' | 'assumption' | 'thesis' | 'weight';

export type ReviewItem = {
  id: string;
  kind: ReviewKind;
  positionId: Id;
  eventId: Id | null;
  ticker: string;
  title: string;
  metric: string;
};

type ReviewSource = {
  positions: Position[];
  theses: Thesis[];
  assumptions: Assumption[];
  events: Event[];
};

export function getReviewItems({
  positions,
  theses,
  assumptions,
  events,
}: ReviewSource): ReviewItem[] {
  const positionById = new Map(positions.map((position) => [position.id, position]));
  const thesisById = new Map(theses.map((thesis) => [thesis.id, thesis]));
  const items: ReviewItem[] = [];

  for (const event of events) {
    const position = positionById.get(event.positionId);
    if (!position || event.check !== null || daysUntil(event.date) >= 0) continue;
    items.push({
      id: `event-${event.id}`,
      kind: 'event',
      positionId: position.id,
      eventId: event.id,
      ticker: position.ticker,
      title: event.title,
      metric: `${-daysUntil(event.date)}일 전`,
    });
  }

  for (const assumption of assumptions) {
    const thesis = thesisById.get(assumption.thesisId);
    const position = thesis && positionById.get(thesis.positionId);
    const isFinalStage = assumption.currentStage >= assumption.stages.length - 1;
    if (!position || assumption.deadline === null || isFinalStage) continue;
    if (daysUntil(assumption.deadline) >= 0) continue;
    items.push({
      id: `assumption-${assumption.id}`,
      kind: 'assumption',
      positionId: position.id,
      eventId: null,
      ticker: position.ticker,
      title: assumption.content,
      metric: `${-daysUntil(assumption.deadline)}일 지남`,
    });
  }

  for (const thesis of theses) {
    const position = positionById.get(thesis.positionId);
    const daysSinceCheck = -daysUntil(thesis.lastCheckedAt);
    if (!position || daysSinceCheck < STALE_THESIS_DAYS) continue;
    items.push({
      id: `thesis-${thesis.id}`,
      kind: 'thesis',
      positionId: position.id,
      eventId: null,
      ticker: position.ticker,
      title: '테제 점검',
      metric: `${daysSinceCheck}일 전`,
    });
  }

  for (const position of positions) {
    if (!isOutOfRange(position, positions)) continue;
    items.push({
      id: `weight-${position.id}`,
      kind: 'weight',
      positionId: position.id,
      eventId: null,
      ticker: position.ticker,
      title: '비중 이탈',
      metric: formatWeight(currentWeight(position, positions)),
    });
  }

  return items;
}
