import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useState, type ComponentProps } from 'react';
import { StyleSheet, View } from 'react-native';
import { useAppTheme, useSettings } from '../state/AppContext';
import { AppText, Button, Screen } from '../ui/components';
import { radius, spacing } from '../ui/theme';

type IconName = ComponentProps<typeof Ionicons>['name'];

const PAGES: { icon: IconName; title: string; body: string }[] = [
  {
    icon: 'calculator',
    title: 'Know your real profit',
    body: 'Enter your price, costs, VAT, marketplace commissions and payment fees. ProfitCalc shows the profit, margin and markup that are actually left for you.',
  },
  {
    icon: 'trending-up',
    title: 'Price with confidence',
    body: 'Simulate discounts, find the price for a target margin and calculate the break-even ROAS before you spend on ads.',
  },
  {
    icon: 'lock-closed',
    title: 'Private and offline',
    body: 'No account, no ads, no tracking. Your products stay on your phone, and you can back them up to a file whenever you like.',
  },
];

export default function OnboardingScreen() {
  const { colors } = useAppTheme();
  const { update } = useSettings();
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
          <View style={styles.dots} accessibilityLabel={`Step ${page + 1} of ${PAGES.length}`}>
            {PAGES.map((p, i) => (
              <View key={p.title} style={[styles.dot, { backgroundColor: i === page ? colors.primary : colors.border }]} />
            ))}
          </View>
          <View style={styles.buttons}>
            {!last ? (
              <View style={styles.flex}>
                <Button label="Skip" variant="ghost" onPress={finish} />
              </View>
            ) : null}
            <View style={styles.flex}>
              <Button label={last ? 'Get started' : 'Next'} onPress={last ? finish : () => setPage(page + 1)} />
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
