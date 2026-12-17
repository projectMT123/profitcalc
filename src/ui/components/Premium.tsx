import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { FREE_LIMITS, type PremiumFeature } from '../../features/premium/config';
import type { Strings } from '../../i18n';
import { useAppTheme, usePremium, useT } from '../../state/AppContext';
import { radius, spacing } from '../theme';
import { AppText } from './AppText';
import { Button } from './Button';
import { Card } from './Card';

export function PremiumBadge() {
  const { colors } = useAppTheme();
  const t = useT();
  return (
    <View style={[styles.badge, { backgroundColor: colors.premiumMuted }]} accessibilityLabel={t.premium.badge}>
      <Ionicons name="diamond" size={11} color={colors.premium} />
      <AppText variant="caption" tone="premium">
        PRO
      </AppText>
    </View>
  );
}

export function openPaywall(feature?: PremiumFeature) {
  router.push(feature ? { pathname: '/premium', params: { feature } } : '/premium');
}

/** Renders children for premium users, otherwise an upsell card for the feature. */
export function PremiumGate({ feature, children }: { feature: PremiumFeature; children: ReactNode }) {
  const { isPremium, status } = usePremium();
  const t = useT();
  if (isPremium) return <>{children}</>;
  const copy = featureCopy(t, feature);
  return (
    <Card tone="premium">
      <View style={styles.row}>
        <PremiumBadge />
        <AppText variant="heading" style={{ flex: 1 }}>
          {copy.title}
        </AppText>
      </View>
      <AppText tone="muted">{copy.body}</AppText>
      {status === 'pending' ? (
        <AppText variant="caption" tone="muted">
          {t.premium.gatePending}
        </AppText>
      ) : null}
      <Button label={t.settings.unlock} variant="premium" icon="lock-open" onPress={() => openPaywall(feature)} />
    </Card>
  );
}

/** Title and body for a premium feature, with the free-tier limits filled in. */
export function featureCopy(t: Strings, feature: PremiumFeature): { title: string; body: string } {
  const f = t.premium.features[feature];
  const limit = feature === 'unlimitedHistory' ? FREE_LIMITS.historyEntries : FREE_LIMITS.savedProducts;
  return { title: f.title, body: f.body(limit) };
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: radius.pill,
    alignSelf: 'flex-start',
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
});
