import { Button } from '@coinbase/cds-mobile/buttons/Button';
import { IconButton } from '@coinbase/cds-mobile/buttons/IconButton';
import { ListCellFallback } from '@coinbase/cds-mobile/cells/ListCellFallback';
import { useTheme } from '@coinbase/cds-mobile/hooks/useTheme';
import { Box } from '@coinbase/cds-mobile/layout/Box';
import { HStack } from '@coinbase/cds-mobile/layout/HStack';
import { VStack } from '@coinbase/cds-mobile/layout/VStack';
import { SectionHeader } from '@coinbase/cds-mobile/section-header/SectionHeader';
import { Text } from '@coinbase/cds-mobile/typography/Text';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { SectionList } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { hasQuantity, usePositions } from '@/api/positions';
import { PositionCell } from '@/components/position-cell';
import { BottomTabInset } from '@/constants/theme';

export default function PositionsScreen() {
  const theme = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { data, isPending, isError, refetch } = usePositions();
  const [refreshing, setRefreshing] = useState(false);
  const positions = data ?? [];
  const sections = [
    { title: '보유', data: positions.filter(hasQuantity) },
    { title: '수량 미입력', data: positions.filter((position) => !hasQuantity(position)) },
  ].filter((section) => section.data.length > 0);

  async function refresh() {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }

  function renderEmpty() {
    if (isPending) {
      return (
        <VStack accessibilityLabel="포지션 불러오는 중">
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
          <Text color="fgMuted">포지션을 불러오지 못했습니다.</Text>
          <Button compact onPress={() => refetch()}>
            다시 시도
          </Button>
        </VStack>
      );
    }
    return (
      <Box alignItems="center" paddingTop={8}>
        <Text color="fgMuted">아직 추가한 종목이 없습니다.</Text>
      </Box>
    );
  }

  return (
    <SectionList
      style={{ backgroundColor: theme.color.bg }}
      contentContainerStyle={{
        paddingTop: insets.top + 16,
        paddingBottom: insets.bottom + BottomTabInset + 32,
      }}
      sections={sections}
      stickySectionHeadersEnabled={false}
      keyExtractor={(position) => position.id}
      renderItem={({ item }) => <PositionCell position={item} />}
      renderSectionHeader={({ section }) => <SectionHeader title={section.title} />}
      ListHeaderComponent={
        <HStack alignItems="center" justifyContent="space-between" paddingX={3} paddingBottom={1}>
          <Text font="title1" accessibilityRole="header">
            포지션
          </Text>
          <IconButton
            name="add"
            variant="secondary"
            accessibilityLabel="종목 추가"
            onPress={() => router.push('/add-position')}
          />
        </HStack>
      }
      ListEmptyComponent={renderEmpty()}
      refreshing={refreshing}
      onRefresh={refresh}
    />
  );
}
