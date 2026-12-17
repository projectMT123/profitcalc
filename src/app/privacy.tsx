import { PRIVACY_EFFECTIVE_DATE, PRIVACY_SECTIONS } from '../content/privacy';
import { AppText, Card, Screen } from '../ui/components';

export default function PrivacyScreen() {
  return (
    <Screen>
      <AppText variant="caption" tone="muted">
        Effective {PRIVACY_EFFECTIVE_DATE}
      </AppText>
      {PRIVACY_SECTIONS.map((s) => (
        <Card key={s.title} title={s.title}>
          <AppText>{s.body}</AppText>
        </Card>
      ))}
    </Screen>
  );
}
