import { Button } from '@coinbase/cds-mobile/buttons/Button';
import { IconButton } from '@coinbase/cds-mobile/buttons/IconButton';
import { ListCellFallback } from '@coinbase/cds-mobile/cells/ListCellFallback';
import { Box } from '@coinbase/cds-mobile/layout/Box';
import { HStack } from '@coinbase/cds-mobile/layout/HStack';
import { VStack } from '@coinbase/cds-mobile/layout/VStack';
import { Text } from '@coinbase/cds-mobile/typography/Text';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { SectionList } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { hasQuantity, type Position, usePositions } from '@/api/positions';
import { PositionCell } from '@/components/position-cell';
import { SortMenu } from '@/components/sort-menu';
import { BottomTabInset } from '@/constants/theme';
import { CONVICTIONS } from '@/lib/position-form';

const SORTS = [
  { key: 'conviction', label: '확신도 높은 순' },
  { key: 'weight', label: '현재 비중 큰 순' },
  { key: 'ticker', label: '티커 순' },
  { key: 'added', label: '추가한 순' },
] as const;

type SortKey = (typeof SORTS)[number]['key'];

const COMPARE: Record<Exclude<SortKey, 'added'>, (a: Position, b: Position) => number> = {
  ticker: (a, b) => a.ticker.localeCompare(b.ticker),
  conviction: (a, b) => CONVICTIONS.indexOf(b.conviction) - CONVICTIONS.indexOf(a.conviction),
  weight: (a, b) => Number(b.current_weight) - Number(a.current_weight),
};

const GHOST_ROWS = [1, 0.6, 0.3];

export default function PositionsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { data, isPending, isError, refetch } = usePositions();
  const [refreshing, setRefreshing] = useState(false);
  const [sort, setSort] = useState<SortKey>('conviction');
  const positions = data ?? [];
  const sorted = sort === 'added' ? positions : [...positions].sort(COMPARE[sort]);
  const sections = [
    { title: '보유', data: sorted.filter(hasQuantity) },
    { title: '수량 미입력', data: sorted.filter((position) => !hasQuantity(position)) },
  ].filter((section) => section.data.length > 0);

  async function refresh() {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }

  function renderEmpty() {
    if (isPending) {
      return (
        <VStack accessibilityLabel="종목 불러오는 중">
          {[0, 1, 2].map((row) => (
            <ListCellFallback
              key={row}
              media="image"
              title
              description
              detail
              subdetail
              disableRandomRectWidth
            />
          ))}
        </VStack>
      );
    }
    if (isError) {
      return (
        <VStack alignItems="center" gap={2} paddingTop={8}>
          <Text color="fgMuted">종목을 불러오지 못했습니다.</Text>
          <Button compact onPress={() => refetch()}>
            다시 시도
          </Button>
        </VStack>
      );
    }
    return (
      <VStack paddingTop={2}>
        <VStack accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          {GHOST_ROWS.map((opacity) => (
            <HStack
              key={opacity}
              alignItems="center"
              gap={2}
              paddingX={3}
              paddingY={1.5}
              style={{ opacity }}>
              <Box width={40} height={40} borderRadius={1000} background="bgSecondary" />
              <VStack gap={1}>
                <Box width={64} height={14} borderRadius={1000} background="bgSecondary" />
                <Box width={140} height={12} borderRadius={1000} background="bgSecondary" />
              </VStack>
            </HStack>
          ))}
        </VStack>
        <VStack gap={3} paddingX={3} paddingTop={4}>
          <Text font="title3" accessibilityRole="header">
            첫 종목을 추가해 보세요
          </Text>
          <Button block onPress={() => router.push('/add-position')}>
            종목 추가
          </Button>
        </VStack>
      </VStack>
    );
  }

  return (
    <VStack flexGrow={1} background="bg">
      <HStack
        alignItems="center"
        justifyContent="space-between"
        paddingX={3}
        paddingBottom={1}
        style={{ paddingTop: insets.top + 8 }}>
        <Text font="title3" accessibilityRole="header">
          종목
        </Text>
        <HStack alignItems="center" gap={1}>
          {positions.length > 1 && <SortMenu options={SORTS} value={sort} onChange={setSort} />}
          <IconButton
            name="add"
            variant="primary"
            accessibilityLabel="종목 추가"
            onPress={() => router.push('/add-position')}
          />
        </HStack>
      </HStack>
      <SectionList
        style={{ flex: 1 }}
        contentContainerStyle={{
          paddingBottom: insets.bottom + BottomTabInset + 32,
        }}
        sections={sections}
        stickySectionHeadersEnabled={false}
        keyExtractor={(position) => position.id}
        renderItem={({ item }) => <PositionCell position={item} />}
        renderSectionHeader={({ section }) => {
          const first = section.title === sections[0].title;
          return (
          <VStack background="bg">
            {!first && (
              <Box paddingX={3} paddingTop={2}>
                <Box height={1} background="bgLine" />
              </Box>
            )}
            <HStack
              alignItems="baseline"
              gap={0.75}
              paddingX={3}
              paddingTop={first ? 2 : 3}
              paddingBottom={1}>
              <Text font="headline" accessibilityRole="header">
                {section.title}
              </Text>
              <Text font="label2" color="fgMuted">
                {section.data.length}
              </Text>
            </HStack>
          </VStack>
          );
        }}
        ListEmptyComponent={renderEmpty()}
        refreshing={refreshing}
        onRefresh={refresh}
      />
    </VStack>
  );
}
