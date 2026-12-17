import { DarkTheme, DefaultTheme, SplashScreen, Stack, ThemeProvider, type ErrorBoundaryProps } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppProviders, useAppTheme, useSettings } from '../state/AppContext';
import { AppText, Button } from '../ui/components';
import { spacing } from '../ui/theme';

void SplashScreen.preventAutoHideAsync();

function Navigation() {
  const theme = useAppTheme();
  const { ready } = useSettings();

  useEffect(() => {
    if (ready) void SplashScreen.hideAsync();
  }, [ready]);

  const navTheme = useMemo(() => {
    const base = theme.dark ? DarkTheme : DefaultTheme;
    return {
      ...base,
      colors: {
        ...base.colors,
        primary: theme.colors.primary,
        background: theme.colors.background,
        card: theme.colors.surface,
        text: theme.colors.text,
        border: theme.colors.border,
      },
    };
  }, [theme]);

  if (!ready) return null;

  return (
    <ThemeProvider value={navTheme}>
      <StatusBar style={theme.dark ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerTintColor: theme.colors.primary, headerTitleStyle: { color: theme.colors.text } }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="onboarding" options={{ headerShown: false, gestureEnabled: false }} />
        <Stack.Screen name="premium" options={{ presentation: 'modal', title: 'ProfitCalc Premium' }} />
        <Stack.Screen name="privacy" options={{ title: 'Privacy policy' }} />
        <Stack.Screen name="product/[id]" options={{ title: 'Edit product' }} />
        <Stack.Screen name="tools/discount" options={{ title: 'Discount simulator' }} />
        <Stack.Screen name="tools/target" options={{ title: 'Target price' }} />
        <Stack.Screen name="tools/roas" options={{ title: 'Contribution & ROAS' }} />
        <Stack.Screen name="tools/compare" options={{ title: 'Compare products' }} />
      </Stack>
    </ThemeProvider>
  );
}

function FatalError({ message, onRetry }: { message: string; onRetry: () => void }) {
  const { colors } = useAppTheme();
  return (
    <View style={[styles.fatal, { backgroundColor: colors.background }]}>
      <AppText variant="title" align="center">
        Something went wrong
      </AppText>
      <AppText align="center" tone="muted">
        {message}
      </AppText>
      <Button label="Try again" onPress={onRetry} />
    </View>
  );
}

export default function RootLayout() {
  const [dbError, setDbError] = useState<Error | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (dbError) void SplashScreen.hideAsync();
  }, [dbError]);

  return (
    <SafeAreaProvider>
      {dbError ? (
        <FatalError
          message={`Your data could not be opened. ${dbError.message}`}
          onRetry={() => {
            setDbError(null);
            setAttempt((a) => a + 1);
          }}
        />
      ) : (
        <AppProviders key={attempt} onDatabaseError={setDbError}>
          <Navigation />
        </AppProviders>
      )}
    </SafeAreaProvider>
  );
}

/** Route-level error boundary: shows a recoverable error instead of a blank crash. */
export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  return <FatalError message={error.message} onRetry={() => void retry()} />;
}

const styles = StyleSheet.create({
  fatal: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl, gap: spacing.lg },
});
