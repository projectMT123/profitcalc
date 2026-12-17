import { useState } from 'react';
import { StyleSheet, TextInput, View, type KeyboardTypeOptions } from 'react-native';
import { useAppTheme } from '../../state/AppContext';
import { radius, spacing } from '../theme';
import { AppText } from './AppText';

interface BaseFieldProps {
  label: string;
  value: string;
  onChangeText: (v: string) => void;
  error?: string | undefined;
  hint?: string;
  placeholder?: string;
  prefix?: string;
  suffix?: string;
  keyboardType?: KeyboardTypeOptions;
  multiline?: boolean;
  maxLength?: number;
  testID?: string;
}

function Field({
  label,
  value,
  onChangeText,
  error,
  hint,
  placeholder,
  prefix,
  suffix,
  keyboardType,
  multiline,
  maxLength,
  testID,
}: BaseFieldProps) {
  const { colors } = useAppTheme();
  const [focused, setFocused] = useState(false);
  const borderColor = error ? colors.negative : focused ? colors.primary : colors.border;
  return (
    <View style={styles.wrap}>
      <AppText variant="label" tone="muted" nativeID={`${label}-label`}>
        {label}
      </AppText>
      <View style={[styles.box, { borderColor, backgroundColor: colors.inputBackground }]}>
        {prefix ? (
          <AppText variant="body" tone="muted">
            {prefix}
          </AppText>
        ) : null}
        <TextInput
          testID={testID}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={colors.textMuted}
          keyboardType={keyboardType}
          multiline={multiline}
          maxLength={maxLength}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          accessibilityLabel={label}
          accessibilityHint={error ?? hint}
          style={[styles.input, { color: colors.text }, multiline && styles.multiline]}
          selectionColor={colors.primary}
          maxFontSizeMultiplier={1.6}
        />
        {suffix ? (
          <AppText variant="body" tone="muted">
            {suffix}
          </AppText>
        ) : null}
      </View>
      {error ? (
        <AppText variant="caption" tone="negative" accessibilityLiveRegion="polite">
          {error}
        </AppText>
      ) : hint ? (
        <AppText variant="caption" tone="muted">
          {hint}
        </AppText>
      ) : null}
    </View>
  );
}

/** Keeps only characters a decimal number can contain while typing. */
export function sanitizeDecimalInput(text: string): string {
  return text.replace(/[^0-9.,]/g, '').slice(0, 20);
}

export function NumberField(props: Omit<BaseFieldProps, 'keyboardType' | 'multiline'>) {
  return (
    <Field
      {...props}
      placeholder={props.placeholder ?? '0'}
      keyboardType="decimal-pad"
      onChangeText={(t) => props.onChangeText(sanitizeDecimalInput(t))}
    />
  );
}

export function TextField(props: Omit<BaseFieldProps, 'keyboardType'>) {
  return <Field {...props} keyboardType="default" />;
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.xs, flex: 1, minWidth: 140 },
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    minHeight: 48,
    gap: spacing.sm,
  },
  input: { flex: 1, fontSize: 17, paddingVertical: spacing.sm, fontVariant: ['tabular-nums'] },
  multiline: { minHeight: 80, textAlignVertical: 'top' },
});
