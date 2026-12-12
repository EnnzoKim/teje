import { Button } from '@coinbase/cds-mobile/buttons/Button';
import { TextInput } from '@coinbase/cds-mobile/controls/TextInput';
import { useTheme } from '@coinbase/cds-mobile/hooks/useTheme';
import { Icon } from '@coinbase/cds-mobile/icons/Icon';
import { Fallback } from '@coinbase/cds-mobile/layout/Fallback';
import { HStack } from '@coinbase/cds-mobile/layout/HStack';
import { VStack } from '@coinbase/cds-mobile/layout/VStack';
import { Tray } from '@coinbase/cds-mobile/overlays/tray/Tray';
import { Text } from '@coinbase/cds-mobile/typography/Text';
import { useHeaderHeight } from 'expo-router/react-navigation';
import { useEffect, useState } from 'react';
import { Pressable, useWindowDimensions } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import Animated, {
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { ApiError } from '@/api/positions';
import { type Stock, type StockSearchError, useStockSearch } from '@/api/stocks';
import { StockLogo } from '@/components/stock-logo';

const AUTO_SEARCH_DELAY_MS = 500;
const AUTO_SEARCH_MIN_LENGTH = 2;
const HANDLE_HEIGHT = 24;
const STATUS_ICON = { fontSize: 48, width: 48, height: 48, lineHeight: 48 };

function searchErrorMessage(error: Error) {
  const body = error instanceof ApiError ? (error.body as Partial<StockSearchError>) : undefined;
  if (body?.code === 'upstream_rate_limited') {
    return `요청이 몰렸습니다. ${body.retry_after_seconds ?? 60}초 뒤에 다시 검색하세요.`;
  }
  if (body?.code === 'upstream_timeout') {
    return '응답이 늦어지고 있습니다. 잠시 후 다시 검색하세요.';
  }
  if (body?.code === 'upstream_error') {
    return '검색 서비스에 문제가 있습니다. 잠시 후 다시 검색하세요.';
  }
  return '검색하지 못했습니다. 연결을 확인하세요.';
}

type StockSearchProps = { height: number; onSelect: (stock: Stock) => void };

type StockSearchTrayProps = {
  onClose: () => void;
  onSelect: (stock: Stock) => Promise<void>;
};

export function StockSearchTray({ onClose, onSelect }: StockSearchTrayProps) {
  const { height } = useWindowDimensions();
  const sheetHeight = height - useHeaderHeight();

  return (
    <Tray
      onCloseComplete={onClose}
      handleBarVariant="inside"
      styles={{
        handleBar: { paddingTop: 8, paddingBottom: 12 },
        handleBarHandle: { opacity: 0.2 },
      }}
      verticalDrawerPercentageOfView={sheetHeight / height}
      handleBarAccessibilityLabel="검색 닫기">
      {({ handleClose }) => (
        <StockSearch
          height={sheetHeight - HANDLE_HEIGHT}
          onSelect={async (stock) => {
            await onSelect(stock);
            handleClose();
          }}
        />
      )}
    </Tray>
  );
}

function StockSearch({ height, onSelect }: StockSearchProps) {
  const [text, setText] = useState('');
  const [query, setQuery] = useState('');
  const typed = text.trim();
  const search = useStockSearch(typed.length === 0 ? '' : query);

  useEffect(() => {
    if (typed.length < AUTO_SEARCH_MIN_LENGTH) {
      return;
    }
    const timer = setTimeout(() => setQuery(typed), AUTO_SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [typed]);

  function renderStatus() {
    if (typed.length === 0 || query.length === 0) {
      return null;
    }
    if (search.isPending) {
      return (
        <VStack accessibilityLabel="검색 중">
          {[0, 1, 2].map((row) => (
            <HStack key={row} gap={1.5} paddingY={1.5} alignItems="center">
              <Fallback shape="circle" width={40} height={40} />
              <VStack gap={1} paddingY={0.5}>
                <Fallback width={56} height={16} disableRandomRectWidth />
                <Fallback width={160} height={14} disableRandomRectWidth />
              </VStack>
            </HStack>
          ))}
        </VStack>
      );
    }
    if (search.isError) {
      return (
        <VStack gap={1.5} alignItems="center" paddingTop={6}>
          <Icon name="warning" size="l" color="fgMuted" styles={{ icon: STATUS_ICON }} />
          <Text font="label1" color="fgMuted" align="center">
            {searchErrorMessage(search.error)}
          </Text>
          <Button compact variant="secondary" onPress={() => search.refetch()}>
            다시 검색
          </Button>
        </VStack>
      );
    }
    if (search.data.length === 0) {
      return (
        <VStack gap={1.5} alignItems="center" paddingTop={6}>
          <Icon name="unknown" size="l" color="fgMuted" styles={{ icon: STATUS_ICON }} />
          <Text font="label1" color="fgMuted" align="center">
            결과가 없습니다
          </Text>
        </VStack>
      );
    }
    return (
      <VStack>
        {search.data.map((stock) => (
          <StockRow
            key={`${stock.ticker}-${stock.kind}`}
            stock={stock}
            onPress={() => onSelect(stock)}
          />
        ))}
      </VStack>
    );
  }

  return (
    <VStack background="bg" height={height}>
      <VStack gap={2} paddingX={3} paddingTop={1} paddingBottom={1}>
        <TextInput
          accessibilityLabel="종목 검색"
          placeholder="회사 이름 또는 티커"
          start={<Icon name="search" size="s" color="fgMuted" paddingStart={2} paddingEnd={0.5} />}
          value={text}
          onChangeText={setText}
          onSubmitEditing={() => setQuery(typed)}
          submitBehavior="submit"
          returnKeyType="search"
          autoFocus
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="ascii-capable"
        />
      </VStack>
      <KeyboardAwareScrollView style={{ flex: 1 }} keyboardShouldPersistTaps="handled">
        <VStack paddingX={3} paddingBottom={4}>
          {renderStatus()}
        </VStack>
      </KeyboardAwareScrollView>
    </VStack>
  );
}

export function StockSummary({ stock }: { stock: Stock }) {
  return (
    <HStack gap={1.5} paddingY={1.5} alignItems="center">
      <StockLogo ticker={stock.ticker} />
      <VStack flexGrow={1} flexShrink={1}>
        <Text font="headline">{stock.ticker}</Text>
        <Text font="label2" color="fgMuted" numberOfLines={1}>
          {stock.name}
        </Text>
      </VStack>
    </HStack>
  );
}

type StockRowProps = { stock: Stock; onPress: () => void };

function StockRow({ stock, onPress }: StockRowProps) {
  const theme = useTheme();
  const pressed = useSharedValue(0);
  const inset = theme.space[1.5];
  const feedback = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(
      pressed.get(),
      [0, 1],
      [theme.color.bg, theme.color.bgSecondary],
    ),
    transform: [{ scale: 1 - 0.02 * pressed.get() }],
  }));

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      onPressIn={() => pressed.set(withTiming(1, { duration: 120 }))}
      onPressOut={() => pressed.set(withTiming(0, { duration: 240 }))}>
      <Animated.View
        style={[
          {
            marginHorizontal: -inset,
            paddingHorizontal: inset,
            borderRadius: theme.borderRadius[300],
          },
          feedback,
        ]}>
        <StockSummary stock={stock} />
      </Animated.View>
    </Pressable>
  );
}
