import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useState, type ComponentProps } from 'react';
import { StyleSheet, View } from 'react-native';
import { useAppTheme, useSettings, useT } from '../state/AppContext';
import { AppText, Button, Screen } from '../ui/components';
import { radius, spacing } from '../ui/theme';

type IconName = ComponentProps<typeof Ionicons>['name'];

const ICONS: IconName[] = ['calculator', 'trending-up', 'lock-closed'];

export default function OnboardingScreen() {
  const { colors } = useAppTheme();
  const { update } = useSettings();
  const t = useT();
  const O = t.onboarding;
  const PAGES = O.pages.map((p, i) => ({ ...p, icon: ICONS[i] ?? 'calculator' }));
  const [page, setPage] = useState(0);
  const current = PAGES[page]!;
  const last = page === PAGES.length - 1;

  async function finish() {
    await update({ onboardingCompleted: true });
    router.replace('/');
  }

  return (
    <Screen
      padTop
      contentStyle={styles.content}
      footer={
        <View style={styles.footer}>
          <View style={styles.dots} accessibilityLabel={O.step(page + 1, PAGES.length)}>
            {PAGES.map((p, i) => (
              <View key={p.title} style={[styles.dot, { backgroundColor: i === page ? colors.primary : colors.border }]} />
            ))}
          </View>
          <View style={styles.buttons}>
            {!last ? (
              <View style={styles.flex}>
                <Button label={O.skip} variant="ghost" onPress={finish} />
              </View>
            ) : null}
            <View style={styles.flex}>
              <Button label={last ? O.start : O.next} onPress={last ? finish : () => setPage(page + 1)} />
            </View>
          </View>
        </View>
      }
    >
      <View style={[styles.iconCircle, { backgroundColor: colors.primaryMuted }]}>
        <Ionicons name={current.icon} size={56} color={colors.primary} />
      </View>
      <AppText variant="display" align="center" accessibilityRole="header">
        {current.title}
      </AppText>
      <AppText tone="muted" align="center" style={styles.body}>
        {current.body}
      </AppText>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', gap: spacing.xl },
  iconCircle: { width: 120, height: 120, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  body: { fontSize: 17, lineHeight: 25, maxWidth: 420 },
  footer: { gap: spacing.md },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: spacing.sm },
  dot: { width: 8, height: 8, borderRadius: 4 },
  buttons: { flexDirection: 'row', gap: spacing.md },
  flex: { flex: 1 },
});
