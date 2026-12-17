import { DarkTheme, DefaultTheme, SplashScreen, Stack, ThemeProvider, type ErrorBoundaryProps } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppProviders, useAppTheme, useSettings, useT } from '../state/AppContext';
import { AppText, Button } from '../ui/components';
import { spacing } from '../ui/theme';

void SplashScreen.preventAutoHideAsync();

function Navigation() {
  const theme = useAppTheme();
  const t = useT();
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
        <Stack.Screen name="premium" options={{ presentation: 'modal', title: t.titles.premium }} />
        <Stack.Screen name="privacy" options={{ title: t.titles.privacy }} />
        <Stack.Screen name="product/[id]" options={{ title: t.titles.editProduct }} />
        <Stack.Screen name="tools/discount" options={{ title: t.titles.discount }} />
        <Stack.Screen name="tools/target" options={{ title: t.titles.target }} />
        <Stack.Screen name="tools/roas" options={{ title: t.titles.roas }} />
        <Stack.Screen name="tools/compare" options={{ title: t.titles.compare }} />
      </Stack>
    </ThemeProvider>
  );
}

function FatalError({
  message,
  onRetry,
  prefixDataError = false,
}: {
  message: string;
  onRetry: () => void;
  prefixDataError?: boolean;
}) {
  const { colors } = useAppTheme();
  const t = useT();
  return (
    <View style={[styles.fatal, { backgroundColor: colors.background }]}>
      <AppText variant="title" align="center">
        {t.common.somethingWrong}
      </AppText>
      <AppText align="center" tone="muted">
        {prefixDataError ? t.errors.dataOpen(message) : message}
      </AppText>
      <Button label={t.common.tryAgain} onPress={onRetry} />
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
          message={dbError.message}
          prefixDataError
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
