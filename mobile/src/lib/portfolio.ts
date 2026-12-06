import type { Position } from '@/types';

export function positionValue(position: Position): number | null {
  if (position.quantity === null || position.currentPrice === null) return null;
  return position.quantity * position.currentPrice;
}

export function totalValue(positions: Position[]): number {
  return positions.reduce((sum, position) => sum + (positionValue(position) ?? 0), 0);
}

export function currentWeight(position: Position, positions: Position[]): number | null {
  const value = positionValue(position);
  const total = totalValue(positions);
  if (value === null || total === 0) return null;
  return (value / total) * 100;
}

export function isOutOfRange(position: Position, positions: Position[]): boolean {
  const weight = currentWeight(position, positions);
  if (weight === null || position.targetWeight === null || position.tolerance === null) {
    return false;
  }
  return Math.abs(weight - position.targetWeight) > position.tolerance;
}

const MIN_WEIGHT_SCALE = 10;
const WEIGHT_SCALE_STEP = 10;

export function weightScale(positions: Position[]): number {
  const peak = positions.reduce((max, position) => {
    const weight = currentWeight(position, positions) ?? 0;
    const upper = (position.targetWeight ?? 0) + (position.tolerance ?? 0);
    return Math.max(max, weight, upper);
  }, MIN_WEIGHT_SCALE);
  return Math.min(Math.ceil(peak / WEIGHT_SCALE_STEP) * WEIGHT_SCALE_STEP, 100);
}

export function sortByWeight(positions: Position[]): Position[] {
  return [...positions].sort(
    (a, b) => (currentWeight(b, positions) ?? -1) - (currentWeight(a, positions) ?? -1),
  );
}

export function formatWeight(weight: number | null): string {
  if (weight === null) return '–';
  return `${weight.toFixed(1)}%`;
}
