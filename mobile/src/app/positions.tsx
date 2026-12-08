import { useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { usePositions } from '@/api/positions';
import { PositionCard } from '@/components/position-card';
import { ScreenTitle } from '@/components/screen-title';
import { BottomTabInset, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export default function PositionsScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { data, isPending, isError, refetch } = usePositions();
  const [refreshing, setRefreshing] = useState(false);

  async function refresh() {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }

  function renderEmpty() {
    if (isPending) {
      return <ActivityIndicator style={styles.state} />;
    }
    if (isError) {
      return (
        <View style={styles.state}>
          <Text style={[styles.message, { color: theme.textSecondary }]}>
            포지션을 불러오지 못했습니다.
          </Text>
          <Pressable
            onPress={() => refetch()}
            style={({ pressed }) => [
              styles.retry,
              { backgroundColor: theme.backgroundElement },
              pressed && styles.pressed,
            ]}>
            <Text style={[styles.retryLabel, { color: theme.text }]}>다시 시도</Text>
          </Pressable>
        </View>
      );
    }
    return (
      <Text style={[styles.message, styles.state, { color: theme.textSecondary }]}>
        아직 추가한 종목이 없습니다.
      </Text>
    );
  }

  return (
    <FlatList
      style={{ backgroundColor: theme.background }}
      contentContainerStyle={[
        styles.content,
        {
          paddingTop: insets.top + Spacing.three,
          paddingBottom: insets.bottom + BottomTabInset + Spacing.five,
        },
      ]}
      data={data}
      keyExtractor={(position) => position.id}
      renderItem={({ item }) => <PositionCard position={item} />}
      ListHeaderComponent={<ScreenTitle>포지션</ScreenTitle>}
      ListEmptyComponent={renderEmpty()}
      refreshing={refreshing}
      onRefresh={refresh}
    />
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: Spacing.three + Spacing.one,
    gap: Spacing.two + Spacing.one,
  },
  state: {
    alignItems: 'center',
    gap: Spacing.three,
    paddingTop: Spacing.six,
  },
  message: {
    fontSize: 15,
    textAlign: 'center',
  },
  retry: {
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.three,
    borderRadius: Spacing.three,
  },
  retryLabel: {
    fontSize: 15,
    fontWeight: '600',
  },
  pressed: {
    opacity: 0.6,
  },
});
