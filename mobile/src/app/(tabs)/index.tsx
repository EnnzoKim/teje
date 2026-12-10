import { VStack } from '@coinbase/cds-mobile/layout/VStack';
import { Text } from '@coinbase/cds-mobile/typography/Text';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function HomeScreen() {
  const insets = useSafeAreaInsets();

  return (
    <VStack background="bg" flexGrow={1} paddingX={3} style={{ paddingTop: insets.top + 16 }}>
      <Text font="title1" accessibilityRole="header">
        홈
      </Text>
    </VStack>
  );
}
