import { PRIVACY_EFFECTIVE_DATE } from '../content/privacy';
import { useT } from '../state/AppContext';
import { AppText, Card, Screen } from '../ui/components';

export default function PrivacyScreen() {
  const t = useT();
  return (
    <Screen>
      <AppText variant="caption" tone="muted">
        {t.privacy.effective(PRIVACY_EFFECTIVE_DATE)}
      </AppText>
      {t.privacy.sections.map((s) => (
        <Card key={s.title} title={s.title}>
          <AppText>{s.body}</AppText>
        </Card>
      ))}
    </Screen>
  );
}
