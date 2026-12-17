import Ionicons from '@expo/vector-icons/Ionicons';
import { Redirect, Tabs } from 'expo-router';
import type { ComponentProps } from 'react';
import type { ColorValue } from 'react-native';
import { useAppTheme, useSettings, useT } from '../../state/AppContext';

type IconName = ComponentProps<typeof Ionicons>['name'];

function icon(name: IconName) {
  function TabIcon({ color, size }: { color: ColorValue; size: number }) {
    return <Ionicons name={name} color={typeof color === 'number' ? undefined : (color ?? undefined)} size={size} />;
  }
  return TabIcon;
}

export default function TabsLayout() {
  const { colors } = useAppTheme();
  const { settings } = useSettings();
  const t = useT();
  if (!settings.onboardingCompleted) return <Redirect href="/onboarding" />;

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.border },
        headerStyle: { backgroundColor: colors.surface },
        headerTitleStyle: { color: colors.text },
        headerShadowVisible: false,
      }}
    >
      <Tabs.Screen name="index" options={{ title: t.tabs.calculator, tabBarIcon: icon('calculator-outline') }} />
      <Tabs.Screen name="products" options={{ title: t.tabs.products, tabBarIcon: icon('cube-outline') }} />
      <Tabs.Screen name="tools" options={{ title: t.tabs.tools, tabBarIcon: icon('analytics-outline') }} />
      <Tabs.Screen name="history" options={{ title: t.tabs.history, tabBarIcon: icon('time-outline') }} />
      <Tabs.Screen name="settings" options={{ title: t.tabs.settings, tabBarIcon: icon('settings-outline') }} />
    </Tabs>
  );
}
