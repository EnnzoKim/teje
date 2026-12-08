import { Box } from '@coinbase/cds-mobile/layout/Box';
import { HStack } from '@coinbase/cds-mobile/layout/HStack';
import { Text } from '@coinbase/cds-mobile/typography/Text';
import {
  Tabs,
  TabList,
  TabTrigger,
  TabSlot,
  TabTriggerSlotProps,
  TabListProps,
} from 'expo-router/ui';
import { Pressable, View, StyleSheet } from 'react-native';

import { MaxContentWidth } from '@/constants/theme';

export default function AppTabs() {
  return (
    <Tabs>
      <TabSlot style={{ height: '100%' }} />
      <TabList asChild>
        <CustomTabList>
          <TabTrigger name="home" href="/" asChild>
            <TabButton>홈</TabButton>
          </TabTrigger>
          <TabTrigger name="positions" href="/positions" asChild>
            <TabButton>포지션</TabButton>
          </TabTrigger>
        </CustomTabList>
      </TabList>
    </Tabs>
  );
}

export function TabButton({ children, isFocused, ref: _ref, ...props }: TabTriggerSlotProps) {
  return (
    <Pressable {...props} style={({ pressed }) => pressed && styles.pressed}>
      <Box
        background={isFocused ? 'bgTertiary' : 'bgSecondary'}
        paddingX={2}
        paddingY={0.5}
        style={styles.rounded}>
        <Text font="label1" color={isFocused ? 'fg' : 'fgMuted'}>
          {children}
        </Text>
      </Box>
    </Pressable>
  );
}

export function CustomTabList(props: TabListProps) {
  return (
    <View {...props} style={styles.tabListContainer}>
      <HStack
        background="bgSecondary"
        alignItems="center"
        flexGrow={1}
        gap={1}
        paddingX={4}
        paddingY={1}
        style={styles.inner}>
        <Box flexGrow={1}>
          <Text font="label1">Teje</Text>
        </Box>
        {props.children}
      </HStack>
    </View>
  );
}

const styles = StyleSheet.create({
  tabListContainer: {
    position: 'absolute',
    width: '100%',
    padding: 16,
    justifyContent: 'center',
    alignItems: 'center',
    flexDirection: 'row',
  },
  inner: {
    borderRadius: 32,
    maxWidth: MaxContentWidth,
  },
  rounded: {
    borderRadius: 16,
  },
  pressed: {
    opacity: 0.7,
  },
});
