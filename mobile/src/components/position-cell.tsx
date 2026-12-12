import { ListCell } from '@coinbase/cds-mobile/cells/ListCell';
import { HStack } from '@coinbase/cds-mobile/layout/HStack';
import { Text } from '@coinbase/cds-mobile/typography/Text';

import { hasQuantity, type Position } from '@/api/positions';
import { CONVICTION_LABEL, ConvictionMeter } from '@/components/conviction';
import { StockLogo } from '@/components/stock-logo';

export function PositionCell({ position }: { position: Position }) {
  const weight = hasQuantity(position) ? `${position.current_weight}%` : null;
  const label = [
    position.ticker,
    position.name,
    weight && `현재 비중 ${weight}`,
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
      titleNode={
        <HStack gap={1} alignItems="baseline">
          <Text font="headline">{position.ticker}</Text>
          {weight && (
            <Text font="label2" color="fgMuted">
              {weight}
            </Text>
          )}
        </HStack>
      }
      description={position.name ?? undefined}
      end={<ConvictionMeter level={position.conviction} />}
    />
  );
}
