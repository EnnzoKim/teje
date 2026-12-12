import { ListCell } from '@coinbase/cds-mobile/cells/ListCell';

import { hasQuantity, type Position } from '@/api/positions';
import { CONVICTION_LABEL } from '@/components/conviction';
import { StockLogo } from '@/components/stock-logo';

export function PositionCell({ position }: { position: Position }) {
  return (
    <ListCell
      media={<StockLogo ticker={position.ticker} />}
      title={position.ticker}
      description={
        position.target_weight !== null && position.tolerance !== null
          ? `목표 ${position.target_weight}% ±${position.tolerance}`
          : undefined
      }
      detail={hasQuantity(position) ? `${position.current_weight}%` : undefined}
      subdetail={`확신 ${CONVICTION_LABEL[position.conviction]}`}
    />
  );
}
