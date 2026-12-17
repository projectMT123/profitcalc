import Ionicons from '@expo/vector-icons/Ionicons';
import { FlatList, Modal, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppTheme, useT } from '../../state/AppContext';
import { radius, spacing } from '../theme';
import { AppText } from './AppText';

export interface SheetOption<T extends string> {
  value: T;
  label: string;
  description?: string;
}

export function OptionSheet<T extends string>({
  visible,
  title,
  options,
  selected,
  onSelect,
  onClose,
}: {
  visible: boolean;
  title: string;
  options: readonly SheetOption<T>[];
  selected: T | null;
  onSelect: (v: T) => void;
  onClose: () => void;
}) {
  const { colors } = useAppTheme();
  const t = useT();
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={[styles.backdrop, { backgroundColor: colors.overlay }]} onPress={onClose} accessibilityLabel={t.common.close} />
      <View
        style={[styles.sheet, { backgroundColor: colors.surface, paddingBottom: insets.bottom + spacing.md }]}
        accessibilityViewIsModal
      >
        <View style={styles.header}>
          <AppText variant="heading" accessibilityRole="header">
            {title}
          </AppText>
          <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel={t.common.close} hitSlop={12}>
            <Ionicons name="close" size={24} color={colors.textMuted} />
          </Pressable>
        </View>
        <FlatList
          data={options}
          keyExtractor={(o) => o.value}
          renderItem={({ item }) => {
            const isSelected = item.value === selected;
            return (
              <Pressable
                onPress={() => {
                  onSelect(item.value);
                  onClose();
                }}
                accessibilityRole="button"
                accessibilityState={{ selected: isSelected }}
                accessibilityLabel={item.description ? `${item.label}, ${item.description}` : item.label}
                style={({ pressed }) => [styles.option, { opacity: pressed ? 0.6 : 1, borderColor: colors.border }]}
              >
                <View style={{ flex: 1 }}>
                  <AppText variant="body">{item.label}</AppText>
                  {item.description ? (
                    <AppText variant="caption" tone="muted">
                      {item.description}
                    </AppText>
                  ) : null}
                </View>
                {isSelected ? <Ionicons name="checkmark" size={22} color={colors.primary} /> : null}
              </Pressable>
            );
          }}
        />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1 },
  sheet: { maxHeight: '75%', borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, paddingHorizontal: spacing.lg },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: spacing.lg },
  option: { flexDirection: 'row', alignItems: 'center', minHeight: 52, borderBottomWidth: StyleSheet.hairlineWidth },
});
