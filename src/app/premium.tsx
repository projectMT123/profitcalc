import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import { PREMIUM_FALLBACK_PRICE, PREMIUM_FEATURE_COPY, type PremiumFeature } from '../features/premium/config';
import { useAppTheme, usePremium } from '../state/AppContext';
import { AppText, Button, Card, Screen } from '../ui/components';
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

export default function PremiumScreen() {
  const { colors } = useAppTheme();
  const { feature } = useLocalSearchParams<{ feature?: string }>();
  const premium = usePremium();
  const highlighted = ORDER.includes(feature as PremiumFeature) ? (feature as PremiumFeature) : null;
  const price = premium.product?.displayPrice ?? PREMIUM_FALLBACK_PRICE;

  useEffect(() => {
    if (premium.lastError) {
      Alert.alert('Purchase', premium.lastError.message);
      premium.clearError();
    }
  }, [premium.lastError, premium]);

  if (premium.isPremium) {
    return (
      <Screen contentStyle={styles.center}>
        <Ionicons name="checkmark-circle" size={72} color={colors.positive} />
        <AppText variant="title" align="center">
          Premium is active
        </AppText>
        <AppText tone="muted" align="center">
          Every tool is unlocked. Thank you for supporting an independent, ad-free app.
        </AppText>
        <Button label="Done" onPress={() => router.back()} />
      </Screen>
    );
  }

  return (
    <Screen
      footer={
        <View style={{ gap: spacing.sm }}>
          <Button
            label={`Unlock for ${price}`}
            variant="premium"
            icon="diamond"
            onPress={() => void premium.purchase()}
            loading={premium.busy}
            disabled={premium.status === 'pending'}
          />
          <Button label="Restore purchase" variant="ghost" onPress={() => void premium.restore()} disabled={premium.busy} />
        </View>
      }
    >
      <View style={styles.hero}>
        <Ionicons name="diamond" size={48} color={colors.premium} />
        <AppText variant="title" align="center">
          ProfitCalc Premium
        </AppText>
        <AppText tone="muted" align="center">
          One-time purchase. No subscription, no ads, yours forever on every device signed in to the same store account.
        </AppText>
      </View>
      {premium.status === 'pending' ? (
        <Card>
          <AppText>Your purchase is waiting for approval. Premium unlocks automatically once the store confirms it.</AppText>
        </Card>
      ) : null}
      <Card>
        {ORDER.map((f) => {
          const copy = PREMIUM_FEATURE_COPY[f];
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
        Payment is charged to your App Store or Google Play account. The free calculator stays free.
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
