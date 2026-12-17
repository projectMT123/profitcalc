import type { ReactNode } from 'react';
import { StyleSheet, View, type ViewStyle } from 'react-native';
import { useAppTheme } from '../../state/AppContext';
import { radius, spacing } from '../theme';
import { AppText } from './AppText';

interface CardProps {
  children: ReactNode;
  title?: string;
  subtitle?: string;
  right?: ReactNode;
  style?: ViewStyle;
  tone?: 'default' | 'premium' | 'primary';
}

export function Card({ children, title, subtitle, right, style, tone = 'default' }: CardProps) {
  const { colors } = useAppTheme();
  const bg = tone === 'premium' ? colors.premiumMuted : tone === 'primary' ? colors.primaryMuted : colors.surface;
  return (
    <View style={[styles.card, { backgroundColor: bg, borderColor: colors.border }, style]}>
      {title ? (
        <View style={styles.header}>
          <View style={styles.headerText}>
            <AppText variant="heading" accessibilityRole="header">
              {title}
            </AppText>
            {subtitle ? (
              <AppText variant="caption" tone="muted">
                {subtitle}
              </AppText>
            ) : null}
          </View>
          {right}
        </View>
      ) : null}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.lg, padding: spacing.lg, gap: spacing.md, borderWidth: StyleSheet.hairlineWidth },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  headerText: { flex: 1, gap: 2 },
});
