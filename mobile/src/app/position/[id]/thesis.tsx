import { Button } from '@coinbase/cds-mobile/buttons/Button';
import { IconButton } from '@coinbase/cds-mobile/buttons/IconButton';
import { TextInput } from '@coinbase/cds-mobile/controls/TextInput';
import { HStack } from '@coinbase/cds-mobile/layout/HStack';
import { VStack } from '@coinbase/cds-mobile/layout/VStack';
import { Text } from '@coinbase/cds-mobile/typography/Text';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Keyboard, ScrollView, StyleSheet } from 'react-native';
import { KeyboardAvoidingView } from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { isNotFound, usePosition, useUpdateThesis } from '@/api/positions';
import { StockLogo } from '@/components/stock-logo';
import { THESIS_MAX_LENGTH } from '@/lib/position-form';

const HEADER_PADDING = 8;
const HEADER_HEIGHT = 56;

const styles = StyleSheet.create({
  thesis: { minHeight: 200, maxHeight: 320, textAlignVertical: 'top' },
});

export default function EditThesisScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { data: position } = usePosition(id);
  const updateThesis = useUpdateThesis(id);
  const [draft, setDraft] = useState<string | null>(null);
  const [keyboardOpen, setKeyboardOpen] = useState(false);
  const saved = position?.thesis ?? '';
  const value = draft ?? saved;
  const trimmed = value.trim();
  const canSave = Boolean(position) && trimmed.length > 0 && trimmed !== saved.trim();

  useEffect(() => {
    const show = Keyboard.addListener('keyboardWillShow', () => setKeyboardOpen(true));
    const hide = Keyboard.addListener('keyboardWillHide', () => setKeyboardOpen(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  function save() {
    if (!canSave || updateThesis.isPending) {
      return;
    }
    updateThesis.mutate(trimmed, { onSuccess: () => router.back() });
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
      <VStack background="bg" flexGrow={1}>
        <HStack
          alignItems="center"
          paddingX={3}
          style={{ paddingTop: insets.top + HEADER_PADDING, height: insets.top + HEADER_HEIGHT }}>
          <IconButton
            name="backArrow"
            variant="secondary"
            accessibilityLabel="뒤로"
            disabled={updateThesis.isPending}
            onPress={() => router.back()}
          />
        </HStack>
        <ScrollView
          style={{ flex: 1 }}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive">
          <VStack gap={4} padding={3}>
            <VStack gap={1}>
              {position && (
                <HStack gap={1} alignItems="center">
                  <StockLogo ticker={position.ticker} size={24} />
                  <Text font="headline">{position.ticker}</Text>
                </HStack>
              )}
              <Text font="title1" accessibilityRole="header">
                {saved ? '테제 고치기' : '테제 쓰기'}
              </Text>
            </VStack>
            <TextInput
              label="매수 이유"
              labelFont="label1"
              labelColor="fg"
              placeholder="왜 이 종목인가요?"
              multiline
              maxLength={THESIS_MAX_LENGTH}
              style={styles.thesis}
              value={value}
              onChangeText={setDraft}
              variant={updateThesis.isError ? 'negative' : undefined}
              helperText={
                updateThesis.isError
                  ? isNotFound(updateThesis.error)
                    ? '이 종목을 찾을 수 없어요. 이미 지운 종목일 수 있어요.'
                    : '저장하지 못했습니다. 쓴 내용은 그대로 있으니 잠시 후 다시 시도하세요.'
                  : `${value.length.toLocaleString()} / ${THESIS_MAX_LENGTH.toLocaleString()}자`
              }
            />
          </VStack>
        </ScrollView>
        <VStack
          paddingX={3}
          paddingY={2}
          style={keyboardOpen ? undefined : { paddingBottom: insets.bottom }}>
          <Button block disabled={!canSave} loading={updateThesis.isPending} onPress={save}>
            저장
          </Button>
        </VStack>
      </VStack>
    </KeyboardAvoidingView>
  );
}
