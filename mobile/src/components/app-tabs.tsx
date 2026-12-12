import { useTheme } from '@coinbase/cds-mobile/hooks/useTheme';
import { NativeTabs } from 'expo-router/native-tabs';

export default function AppTabs() {
  const { color } = useTheme();

  return (
    <NativeTabs
      backgroundColor={color.bg}
      indicatorColor={color.bgTertiary}
      tintColor={color.fg}
      labelStyle={{ selected: { color: color.fg } }}>
      <NativeTabs.Trigger name="index" disableAutomaticContentInsets>
        <NativeTabs.Trigger.Label hidden>홈</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: 'house', selected: 'house.fill' }} md="home" />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="positions" disableAutomaticContentInsets>
        <NativeTabs.Trigger.Label hidden>종목</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          sf={{ default: 'chart.pie', selected: 'chart.pie.fill' }}
          md="pie_chart"
        />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
