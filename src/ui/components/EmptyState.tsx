import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps, ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useAppTheme } from '../../state/AppContext';
import { spacing } from '../theme';
import { AppText } from './AppText';

export function EmptyState({
  icon,
  title,
  body,
  action,
}: {
  icon: ComponentProps<typeof Ionicons>['name'];
  title: string;
  body: string;
  action?: ReactNode;
}) {
  const { colors } = useAppTheme();
  return (
    <View style={styles.wrap}>
      <Ionicons name={icon} size={44} color={colors.textMuted} />
      <AppText variant="heading" align="center">
        {title}
      </AppText>
      <AppText tone="muted" align="center">
        {body}
      </AppText>
      {action}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.xxl, paddingHorizontal: spacing.lg },
});
