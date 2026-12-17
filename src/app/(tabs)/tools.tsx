import { router, type Href } from 'expo-router';
import type { ComponentProps } from 'react';
import type Ionicons from '@expo/vector-icons/Ionicons';
import { usePremium, useT } from '../../state/AppContext';
import { AppText, Card, Divider, ListRow, PremiumBadge, Screen, openPaywall } from '../../ui/components';

export default function ToolsScreen() {
  const { isPremium } = usePremium();
  const t = useT();
  const T = t.tools;
  const TOOLS: { href: Href; title: string; subtitle: string; icon: ComponentProps<typeof Ionicons>['name'] }[] = [
    { href: '/tools/discount', title: T.discountTitle, subtitle: T.discountSub, icon: 'pricetags-outline' },
    { href: '/tools/target', title: T.targetTitle, subtitle: T.targetSub, icon: 'locate-outline' },
    { href: '/tools/roas', title: T.roasTitle, subtitle: T.roasSub, icon: 'megaphone-outline' },
    { href: '/tools/compare', title: T.compareTitle, subtitle: T.compareSub, icon: 'git-compare-outline' },
  ];
  return (
    <Screen>
      <AppText tone="muted">
        {T.intro}
      </AppText>
      <Card title={T.advanced} right={isPremium ? undefined : <PremiumBadge />}>
        {TOOLS.map((t, i) => (
          <ListRowWithDivider key={t.title} divider={i > 0}>
            <ListRow title={t.title} subtitle={t.subtitle} icon={t.icon} onPress={() => router.push(t.href)} />
          </ListRowWithDivider>
        ))}
      </Card>
      {!isPremium ? (
        <Card tone="premium" title={T.unlockAll} subtitle={T.unlockAllSub}>
          <ListRow title={T.seePremium} icon="diamond-outline" onPress={() => openPaywall()} />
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
