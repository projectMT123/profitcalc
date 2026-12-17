import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { PREMIUM_FEATURE_COPY, type PremiumFeature } from '../../features/premium/config';
import { useAppTheme, usePremium } from '../../state/AppContext';
import { radius, spacing } from '../theme';
import { AppText } from './AppText';
import { Button } from './Button';
import { Card } from './Card';

export function PremiumBadge() {
  const { colors } = useAppTheme();
  return (
    <View style={[styles.badge, { backgroundColor: colors.premiumMuted }]} accessibilityLabel="Premium feature">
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
  if (isPremium) return <>{children}</>;
  const copy = PREMIUM_FEATURE_COPY[feature];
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
          Your purchase is pending. Premium unlocks automatically once the store confirms it.
        </AppText>
      ) : null}
      <Button label="Unlock Premium" variant="premium" icon="lock-open" onPress={() => openPaywall(feature)} />
    </Card>
  );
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
