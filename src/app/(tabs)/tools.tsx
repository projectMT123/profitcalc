import { router, type Href } from 'expo-router';
import type { ComponentProps } from 'react';
import type Ionicons from '@expo/vector-icons/Ionicons';
import { usePremium } from '../../state/AppContext';
import { AppText, Card, Divider, ListRow, PremiumBadge, Screen, openPaywall } from '../../ui/components';

const TOOLS: { href: Href; title: string; subtitle: string; icon: ComponentProps<typeof Ionicons>['name'] }[] = [
  { href: '/tools/discount', title: 'Discount simulator', subtitle: 'Profit at every discount level and the sales lift you need', icon: 'pricetags-outline' },
  { href: '/tools/target', title: 'Target margin price', subtitle: 'The selling price that hits your margin or markup', icon: 'locate-outline' },
  { href: '/tools/roas', title: 'Contribution margin & ROAS', subtitle: 'Break-even ROAS, max CPA and target ROAS', icon: 'megaphone-outline' },
  { href: '/tools/compare', title: 'Compare products', subtitle: 'Side-by-side profitability of saved products', icon: 'git-compare-outline' },
];

export default function ToolsScreen() {
  const { isPremium } = usePremium();
  return (
    <Screen>
      <AppText tone="muted">
        Tools use the product currently in the calculator. Open a saved product first to analyse it.
      </AppText>
      <Card title="Advanced tools" right={isPremium ? undefined : <PremiumBadge />}>
        {TOOLS.map((t, i) => (
          <ListRowWithDivider key={t.title} divider={i > 0}>
            <ListRow title={t.title} subtitle={t.subtitle} icon={t.icon} onPress={() => router.push(t.href)} />
          </ListRowWithDivider>
        ))}
      </Card>
      {!isPremium ? (
        <Card tone="premium" title="Unlock every tool" subtitle="One-time purchase. No subscription.">
          <ListRow title="See what Premium includes" icon="diamond-outline" onPress={() => openPaywall()} />
        </Card>
      ) : null}
    </Screen>
  );
}

function ListRowWithDivider({ divider, children }: { divider: boolean; children: React.ReactNode }) {
  return (
    <>
      {divider ? <Divider /> : null}
      {children}
    </>
  );
}
