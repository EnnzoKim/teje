import { ListCell } from '@coinbase/cds-mobile/cells/ListCell';

import type { Position } from '@/api/positions';

const CONVICTION_LABEL: Record<Position['conviction'], string> = {
  low: '낮음',
  medium: '보통',
  high: '높음',
};

export function PositionCell({ position }: { position: Position }) {
  return (
    <ListCell
      title={position.ticker}
      description={`목표 ${position.target_weight}% ±${position.tolerance}`}
      detail={`${position.current_weight}%`}
      subdetail={`확신 ${CONVICTION_LABEL[position.conviction]}`}
    />
  );
}
