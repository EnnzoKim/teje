import { Image } from 'expo-image';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useTheme } from '@/hooks/use-theme';
import { logoUrl } from '@/lib/logos';

const LOGO_SCALE = 0.76;

type TickerLogoProps = {
  ticker: string;
  size?: number;
};

export function TickerLogo({ ticker, size = 36 }: TickerLogoProps) {
  const theme = useTheme();
  const [failedTicker, setFailedTicker] = useState<string | null>(null);
  const failed = failedTicker === ticker;

  return (
    <View
      style={[
        styles.container,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: failed ? theme.backgroundSelected : '#FFFFFF',
          borderColor: theme.border,
        },
      ]}>
      {failed ? (
        <Text style={[styles.initial, { color: theme.textSecondary, fontSize: size * 0.42 }]}>
          {ticker.charAt(0)}
        </Text>
      ) : (
        <Image
          source={logoUrl(ticker)}
          style={{ width: size * LOGO_SCALE, height: size * LOGO_SCALE }}
          contentFit="contain"
          transition={150}
          onError={() => setFailedTicker(ticker)}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth,
  },
  initial: {
    fontWeight: '700',
  },
});
