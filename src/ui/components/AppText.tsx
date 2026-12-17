import { Text, type TextProps } from 'react-native';
import { useAppTheme } from '../../state/AppContext';
import { typography, type TypographyVariant } from '../theme';

export interface AppTextProps extends TextProps {
  variant?: TypographyVariant;
  tone?: 'default' | 'muted' | 'primary' | 'positive' | 'negative' | 'premium' | 'onPrimary';
  align?: 'left' | 'center' | 'right';
}

export function AppText({ variant = 'body', tone = 'default', align, style, ...rest }: AppTextProps) {
  const { colors } = useAppTheme();
  const color = {
    default: colors.text,
    muted: colors.textMuted,
    primary: colors.primary,
    positive: colors.positive,
    negative: colors.negative,
    premium: colors.premium,
    onPrimary: colors.textOnPrimary,
  }[tone];
  return (
    <Text
      maxFontSizeMultiplier={1.6}
      {...rest}
      style={[typography[variant], { color, textAlign: align }, style]}
    />
  );
}
