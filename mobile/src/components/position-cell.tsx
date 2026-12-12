import { ListCell } from '@coinbase/cds-mobile/cells/ListCell';
import { Text } from '@coinbase/cds-mobile/typography/Text';

import type { Position } from '@/api/positions';
import { CONVICTION_LABEL, ConvictionMeter } from '@/components/conviction';
import { StockLogo } from '@/components/stock-logo';

export function PositionCell({ position }: { position: Position }) {
  const label = [
    position.ticker,
    position.name,
    `확신 ${CONVICTION_LABEL[position.conviction]}`,
  ]
    .filter(Boolean)
    .join(', ');

  return (
    <ListCell
      spacingVariant="condensed"
      minHeight={64}
      accessibilityLabel={label}
      media={<StockLogo ticker={position.ticker} />}
      titleNode={<Text font="headline">{position.ticker}</Text>}
      description={position.name ?? undefined}
      end={<ConvictionMeter level={position.conviction} />}
    />
  );
}
