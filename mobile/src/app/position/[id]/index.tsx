import { Button } from '@coinbase/cds-mobile/buttons/Button';
import { IconButton } from '@coinbase/cds-mobile/buttons/IconButton';
import { Box } from '@coinbase/cds-mobile/layout/Box';
import { HStack } from '@coinbase/cds-mobile/layout/HStack';
import { VStack } from '@coinbase/cds-mobile/layout/VStack';
import { Alert } from '@coinbase/cds-mobile/overlays/Alert';
import { Text } from '@coinbase/cds-mobile/typography/Text';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { type ReactNode, useState } from 'react';
import { ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { isNotFound, useDeletePosition, usePosition } from '@/api/positions';
import { CONVICTION_LABEL, ConvictionSegments } from '@/components/conviction';
import { StockLogo } from '@/components/stock-logo';

const HEADER_PADDING = 8;
const HEADER_HEIGHT = 56;

type SectionProps = { title: string; action?: ReactNode; children: ReactNode };

function Section({ title, action, children }: SectionProps) {
  return (
    <VStack gap={1}>
      <HStack alignItems="center" justifyContent="space-between" minHeight={40}>
        <Text font="headline" accessibilityRole="header">
          {title}
        </Text>
        {action}
      </HStack>
      {children}
    </VStack>
  );
}

export default function PositionDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { data: position, isPending, error, refetch } = usePosition(id);
  const deletePosition = useDeletePosition(id);
  const [confirming, setConfirming] = useState(false);

  function editThesis() {
    router.push({ pathname: '/position/[id]/thesis', params: { id } });
  }

  function remove() {
    setConfirming(false);
    deletePosition.mutate(undefined, { onSuccess: () => router.back() });
  }

  function renderBody() {
    if (!position) {
      if (isPending) {
        return (
          <VStack gap={2} padding={3} accessibilityLabel="종목 불러오는 중">
            <Box width={56} height={56} borderRadius={1000} background="bgSecondary" />
            <Box width={120} height={24} borderRadius={1000} background="bgSecondary" />
            <Box width={200} height={14} borderRadius={1000} background="bgSecondary" />
          </VStack>
        );
      }
      const missing = isNotFound(error);
      return (
        <VStack alignItems="center" gap={2} padding={3} paddingTop={8}>
          <Text color="fgMuted" align="center">
            {missing
              ? '이 종목을 찾을 수 없어요. 이미 지운 종목일 수 있어요.'
              : '종목을 불러오지 못했습니다.'}
          </Text>
          <Button compact onPress={() => (missing ? router.back() : refetch())}>
            {missing ? '목록으로' : '다시 시도'}
          </Button>
        </VStack>
      );
    }

    return (
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: insets.bottom + 32 }}>
        <VStack gap={4} padding={3}>
          <HStack alignItems="center" justifyContent="space-between" gap={2}>
            <HStack alignItems="center" gap={2} flexShrink={1}>
              <StockLogo ticker={position.ticker} size={56} />
              <VStack flexShrink={1}>
                <Text font="title1" accessibilityRole="header">
                  {position.ticker}
                </Text>
                {position.name && (
                  <Text font="body" color="fgMuted" numberOfLines={1}>
                    {position.name}
                  </Text>
                )}
              </VStack>
            </HStack>
            <Box
              accessible
              accessibilityRole="image"
              accessibilityLabel={`확신 ${CONVICTION_LABEL[position.conviction]}`}>
              <ConvictionSegments level={position.conviction} size="l" />
            </Box>
          </HStack>
          <Section
            title="테제"
            action={
              position.thesis && (
                <Button compact transparent onPress={editThesis}>
                  고치기
                </Button>
              )
            }>
            {position.thesis ? (
              <Text font="body">{position.thesis}</Text>
            ) : (
              <Button block variant="secondary" onPress={editThesis}>
                테제 쓰기
              </Button>
            )}
          </Section>
          <VStack gap={1}>
            <Button
              block
              variant="negative"
              loading={deletePosition.isPending}
              onPress={() => setConfirming(true)}>
              종목 지우기
            </Button>
            {deletePosition.isError && (
              <Text font="label2" color="fgNegative" align="center">
                지우지 못했습니다. 잠시 후 다시 시도하세요.
              </Text>
            )}
          </VStack>
        </VStack>
        <Alert
          visible={confirming}
          onRequestClose={() => setConfirming(false)}
          title={`${position.ticker} 종목을 지울까요?`}
          body="테제 기록도 함께 지워지고 되돌릴 수 없어요."
          preferredActionLabel="지우기"
          preferredActionVariant="negative"
          onPreferredActionPress={remove}
          dismissActionLabel="취소"
          onDismissActionPress={() => setConfirming(false)}
        />
      </ScrollView>
    );
  }

  return (
    <VStack background="bg" flexGrow={1}>
      <HStack
        alignItems="center"
        paddingX={3}
        style={{ paddingTop: insets.top + HEADER_PADDING, height: insets.top + HEADER_HEIGHT }}>
        <IconButton
          name="backArrow"
          variant="secondary"
          accessibilityLabel="뒤로"
          onPress={() => router.back()}
        />
      </HStack>
      {renderBody()}
    </VStack>
  );
}
