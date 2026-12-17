import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import type { StoreErrorKind } from '../features/premium/controller';
import { PREMIUM_FALLBACK_PRICE, type PremiumFeature } from '../features/premium/config';
import type { Strings } from '../i18n';
import { useAppTheme, usePremium, useT } from '../state/AppContext';
import { AppText, Button, Card, Screen, featureCopy } from '../ui/components';
import { spacing } from '../ui/theme';

const ORDER: PremiumFeature[] = [
  'targetPrice',
  'discountSimulator',
  'roas',
  'comparison',
  'export',
  'unlimitedProducts',
  'unlimitedHistory',
];

export function storeErrorText(t: Strings, kind: StoreErrorKind): string {
  const map: Record<StoreErrorKind, string> = {
    cancelled: t.store.cancelled,
    'already-owned': t.store.alreadyOwned,
    network: t.store.network,
    unavailable: t.store.unavailable,
    pending: t.store.pending,
    unknown: t.store.unknown,
  };
  return map[kind];
}

export default function PremiumScreen() {
  const { colors } = useAppTheme();
  const { feature } = useLocalSearchParams<{ feature?: string }>();
  const premium = usePremium();
  const t = useT();
  const P = t.premium;
  const highlighted = ORDER.includes(feature as PremiumFeature) ? (feature as PremiumFeature) : null;
  const price = premium.product?.displayPrice ?? PREMIUM_FALLBACK_PRICE;

  useEffect(() => {
    if (premium.lastError) {
      Alert.alert(P.purchase, storeErrorText(t, premium.lastError.kind));
      premium.clearError();
    }
  }, [premium.lastError, premium, P, t]);

  if (premium.isPremium) {
    return (
      <Screen contentStyle={styles.center}>
        <Ionicons name="checkmark-circle" size={72} color={colors.positive} />
        <AppText variant="title" align="center">
          {P.activeTitle}
        </AppText>
        <AppText tone="muted" align="center">
          {P.activeBody}
        </AppText>
        <Button label={t.common.done} onPress={() => router.back()} />
      </Screen>
    );
  }

  return (
    <Screen
      footer={
        <View style={{ gap: spacing.sm }}>
          <Button
            label={P.unlockFor(price)}
            variant="premium"
            icon="diamond"
            onPress={() => void premium.purchase()}
            loading={premium.busy}
            disabled={premium.status === 'pending'}
          />
          <Button label={P.restore} variant="ghost" onPress={() => void premium.restore()} disabled={premium.busy} />
        </View>
      }
    >
      <View style={styles.hero}>
        <Ionicons name="diamond" size={48} color={colors.premium} />
        <AppText variant="title" align="center">
          {t.titles.premium}
        </AppText>
        <AppText tone="muted" align="center">
          {P.heroBody}
        </AppText>
      </View>
      {premium.status === 'pending' ? (
        <Card>
          <AppText>{P.pending}</AppText>
        </Card>
      ) : null}
      <Card>
        {ORDER.map((f) => {
          const copy = featureCopy(t, f);
          const active = f === highlighted;
          return (
            <View key={f} style={styles.feature} accessible accessibilityLabel={`${copy.title}. ${copy.body}`}>
              <Ionicons name="checkmark-circle" size={22} color={active ? colors.premium : colors.positive} />
              <View style={{ flex: 1 }}>
                <AppText variant="body" style={active ? styles.bold : undefined}>
                  {copy.title}
                </AppText>
                <AppText variant="caption" tone="muted">
                  {copy.body}
                </AppText>
              </View>
            </View>
          );
        })}
      </Card>
      <AppText variant="caption" tone="muted" align="center">
        {P.footer}
      </AppText>
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.lg },
  hero: { alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.md },
  feature: { flexDirection: 'row', gap: spacing.md, alignItems: 'flex-start', paddingVertical: spacing.xs },
  bold: { fontWeight: '700' },
});
