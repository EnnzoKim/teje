import { useRouter } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PositionCard } from '@/components/position-card';
import { BottomTabInset, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { sortByWeight, weightScale } from '@/lib/portfolio';
import { usePortfolioStore } from '@/store/portfolio';

export default function PositionsScreen() {
  const theme = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const positions = usePortfolioStore((state) => state.positions);
  const theses = usePortfolioStore((state) => state.theses);

  const thesisByPositionId = new Map(theses.map((thesis) => [thesis.positionId, thesis]));
  const scaleMax = weightScale(positions);
  const sorted = sortByWeight(positions);

  return (
    <ScrollView
      style={{ backgroundColor: theme.background }}
      contentContainerStyle={[
        styles.content,
        {
          paddingTop: insets.top + Spacing.three,
          paddingBottom: insets.bottom + BottomTabInset + Spacing.five,
        },
      ]}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: theme.text }]}>포지션</Text>
        <Pressable
          onPress={() => router.push('/add-position')}
          hitSlop={Spacing.two}
          accessibilityLabel="종목 추가"
          style={[styles.addButton, { backgroundColor: theme.backgroundElement }]}>
          <SymbolView
            name={{ ios: 'plus', android: 'add', web: 'add' }}
            size={16}
            weight="semibold"
            tintColor={theme.text}
          />
        </Pressable>
      </View>

      {sorted.length === 0 && (
        <Text style={[styles.empty, { color: theme.textSecondary }]}>없음</Text>
      )}

      {sorted.map((position) => (
        <Pressable
          key={position.id}
          onPress={() => router.push({ pathname: '/position/[id]', params: { id: position.id } })}
          style={({ pressed }) => pressed && styles.pressed}>
          <PositionCard
            position={position}
            positions={positions}
            thesis={thesisByPositionId.get(position.id)}
            scaleMax={scaleMax}
          />
        </Pressable>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: Spacing.three + Spacing.one,
    gap: Spacing.two + Spacing.one,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.one,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  addButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.6,
  },
  empty: {
    fontSize: 15,
    paddingHorizontal: Spacing.one,
  },
});
