import { IconButton } from '@coinbase/cds-mobile/buttons/IconButton';
import { Icon } from '@coinbase/cds-mobile/icons/Icon';
import { Box } from '@coinbase/cds-mobile/layout/Box';
import { HStack } from '@coinbase/cds-mobile/layout/HStack';
import { VStack } from '@coinbase/cds-mobile/layout/VStack';
import { Pressable } from '@coinbase/cds-mobile/system/Pressable';
import { Text } from '@coinbase/cds-mobile/typography/Text';
import { type ComponentRef, useRef, useState } from 'react';
import { Modal, Pressable as Backdrop, StyleSheet, useWindowDimensions, View } from 'react-native';

type SortMenuProps<Key extends string> = {
  options: readonly { key: Key; label: string }[];
  value: Key;
  onChange: (value: Key) => void;
};

const MENU_WIDTH = 200;
const MENU_GAP = 8;

export function SortMenu<Key extends string>({ options, value, onChange }: SortMenuProps<Key>) {
  const window = useWindowDimensions();
  const anchor = useRef<ComponentRef<typeof View>>(null);
  const [position, setPosition] = useState<{ top: number; right: number } | null>(null);
  const current = options.find((option) => option.key === value);

  function open() {
    anchor.current?.measureInWindow((x, y, width, height) => {
      setPosition({ top: y + height + MENU_GAP, right: window.width - x - width });
    });
  }

  function close() {
    setPosition(null);
  }

  return (
    <>
      <View ref={anchor} collapsable={false}>
        <IconButton
          name="arrowsVertical"
          variant="secondary"
          accessibilityLabel={`정렬: ${current?.label ?? ''}`}
          accessibilityHint="누르면 정렬 기준 목록이 열립니다"
          onPress={open}
        />
      </View>
      <Modal
        transparent
        statusBarTranslucent
        navigationBarTranslucent
        animationType="fade"
        visible={position !== null}
        onRequestClose={close}>
        <Backdrop
          style={StyleSheet.absoluteFill}
          accessibilityLabel="정렬 목록 닫기"
          onPress={close}
        />
        {position && (
          <Box
            position="absolute"
            width={MENU_WIDTH}
            background="bg"
            bordered
            borderRadius={400}
            elevation={2}
            overflow="hidden"
            style={position}>
            <VStack paddingY={1} accessibilityRole="radiogroup" accessibilityLabel="정렬 기준">
              {options.map((option) => {
                const selected = option.key === value;
                return (
                  <Pressable
                    key={option.key}
                    block
                    noScaleOnPress
                    background="bg"
                    accessibilityRole="radio"
                    accessibilityState={{ selected }}
                    onPress={() => {
                      onChange(option.key);
                      close();
                    }}>
                    <HStack
                      alignItems="center"
                      justifyContent="space-between"
                      paddingX={2}
                      minHeight={44}>
                      <Text font={selected ? 'label1' : 'label2'}>{option.label}</Text>
                      {selected && <Icon name="checkmark" size="s" color="fg" />}
                    </HStack>
                  </Pressable>
                );
              })}
            </VStack>
          </Box>
        )}
      </Modal>
    </>
  );
}
