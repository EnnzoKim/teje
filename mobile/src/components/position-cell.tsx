import { Box } from '@coinbase/cds-mobile/layout/Box';
import { HStack } from '@coinbase/cds-mobile/layout/HStack';
import { VStack } from '@coinbase/cds-mobile/layout/VStack';
import { Text } from '@coinbase/cds-mobile/typography/Text';
import { useRouter } from 'expo-router';

import type { Position } from '@/api/positions';
import { CONVICTION_LABEL, ConvictionSegments } from '@/components/conviction';
import { PressableRow } from '@/components/pressable-row';
import { StockLogo } from '@/components/stock-logo';

export function PositionCell({ position }: { position: Position }) {
  const router = useRouter();
  const label = [
    position.ticker,
    position.name,
    `확신 ${CONVICTION_LABEL[position.conviction]}`,
  ]
    .filter(Boolean)
    .join(', ');

  return (
    <Box paddingX={3}>
      <PressableRow
        accessibilityLabel={label}
        accessibilityHint="누르면 종목 상세가 열립니다"
        onPress={() => router.push({ pathname: '/position/[id]', params: { id: position.id } })}>
        <HStack gap={1.5} paddingY={1.5} alignItems="center">
          <StockLogo ticker={position.ticker} />
          <VStack flexGrow={1} flexShrink={1}>
            <Text font="headline">{position.ticker}</Text>
            {position.name && (
              <Text font="label2" color="fgMuted" numberOfLines={1}>
                {position.name}
              </Text>
            )}
          </VStack>
          <ConvictionSegments level={position.conviction} />
        </HStack>
      </PressableRow>
    </Box>
  );
}
