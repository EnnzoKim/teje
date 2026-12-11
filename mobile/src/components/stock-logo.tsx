import { Box } from '@coinbase/cds-mobile/layout/Box';
import { Text } from '@coinbase/cds-mobile/typography/Text';
import { useState } from 'react';
import { Image } from 'react-native';

const CLIENT_ID = process.env.EXPO_PUBLIC_BRANDFETCH_CLIENT_ID;

type StockLogoProps = { ticker: string; size?: number };

export function StockLogo({ ticker, size = 40 }: StockLogoProps) {
  const [failedTicker, setFailedTicker] = useState<string | null>(null);
  const pixels = size * 2;
  const showImage = Boolean(CLIENT_ID) && ticker.length > 0 && failedTicker !== ticker;

  return (
    <Box
      width={size}
      height={size}
      borderRadius={1000}
      bordered
      background="bgSecondary"
      alignItems="center"
      justifyContent="center"
      overflow="hidden"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants">
      {showImage ? (
        <Image
          source={{
            uri: `https://cdn.brandfetch.io/ticker/${encodeURIComponent(ticker)}/w/${pixels}/h/${pixels}/fallback/404/icon?c=${CLIENT_ID}`,
          }}
          style={{ width: size, height: size }}
          onError={() => setFailedTicker(ticker)}
        />
      ) : (
        <Text font={size < 32 ? 'label2' : 'headline'} color="fgMuted">
          {ticker.charAt(0)}
        </Text>
      )}
    </Box>
  );
}
