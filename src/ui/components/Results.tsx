import { StyleSheet, View } from 'react-native';
import { useAppTheme } from '../../state/AppContext';
import { radius, spacing } from '../theme';
import { AppText } from './AppText';

export type ValueTone = 'default' | 'positive' | 'negative' | 'muted';

export function ResultRow({
  label,
  value,
  tone = 'default',
  emphasis = false,
  hint,
}: {
  label: string;
  value: string;
  tone?: ValueTone;
  emphasis?: boolean;
  hint?: string;
}) {
  return (
    <View style={styles.row} accessible accessibilityLabel={`${label}: ${value}`}>
      <View style={styles.label}>
        <AppText variant={emphasis ? 'heading' : 'body'} tone={emphasis ? 'default' : 'muted'}>
          {label}
        </AppText>
        {hint ? (
          <AppText variant="caption" tone="muted">
            {hint}
          </AppText>
        ) : null}
      </View>
      <AppText
        variant={emphasis ? 'heading' : 'body'}
        tone={tone}
        style={[styles.value, emphasis && styles.bold]}
        selectable
      >
        {value}
      </AppText>
    </View>
  );
}

export function StatTile({
  label,
  value,
  tone = 'default',
  caption,
}: {
  label: string;
  value: string;
  tone?: ValueTone;
  caption?: string;
}) {
  const { colors } = useAppTheme();
  const bg = tone === 'positive' ? colors.positiveMuted : tone === 'negative' ? colors.negativeMuted : colors.surfaceAlt;
  return (
    <View
      style={[styles.tile, { backgroundColor: bg }]}
      accessible
      accessibilityLabel={`${label}: ${value}${caption ? `, ${caption}` : ''}`}
    >
      <AppText variant="caption" tone="muted">
        {label}
      </AppText>
      <AppText variant="title" tone={tone} adjustsFontSizeToFit numberOfLines={1} style={styles.tabular}>
        {value}
      </AppText>
      {caption ? (
        <AppText variant="caption" tone="muted" numberOfLines={1}>
          {caption}
        </AppText>
      ) : null}
    </View>
  );
}

export function toneFor(n: { isNegative(): boolean; isZero(): boolean } | null): ValueTone {
  if (!n || n.isZero()) return 'default';
  return n.isNegative() ? 'negative' : 'positive';
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing.md, minHeight: 32 },
  label: { flex: 1 },
  value: { fontVariant: ['tabular-nums'], textAlign: 'right' },
  bold: { fontWeight: '700' },
  tile: { flex: 1, minWidth: 140, borderRadius: radius.md, padding: spacing.md, gap: 2 },
  tabular: { fontVariant: ['tabular-nums'] },
});
