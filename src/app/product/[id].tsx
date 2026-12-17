import { router, useLocalSearchParams, useNavigation } from 'expo-router';
import { useEffect, useLayoutEffect, useState } from 'react';
import { Alert, View } from 'react-native';
import { getProduct } from '../../data/productsRepo';
import { emptyProductFields, type ProductFields } from '../../domain/product';
import { ProductForm } from '../../features/calculator/ProductForm';
import { SummaryTiles } from '../../features/calculator/ResultsPanel';
import { useCalculation } from '../../features/calculator/useCalculation';
import { saveProduct } from '../../features/products/actions';
import { useDb, usePremium, useSettings, useT } from '../../state/AppContext';
import { AppText, Button, EmptyState, Screen } from '../../ui/components';

export default function EditProductScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const db = useDb();
  const t = useT();
  const navigation = useNavigation();
  const { settings } = useSettings();
  const { isPremium } = usePremium();
  const [fields, setFields] = useState<ProductFields | null>(null);
  const [missing, setMissing] = useState(false);
  const [saving, setSaving] = useState(false);
  const calc = useCalculation(fields ?? emptyProductFields(), settings.roasBasis);

  useEffect(() => {
    let alive = true;
    void (async () => {
      const p = id ? await getProduct(db, id) : null;
      if (!alive) return;
      if (!p) {
        setMissing(true);
        return;
      }
      const { id: _i, createdAt: _c, updatedAt: _u, ...rest } = p;
      setFields(rest);
    })();
    return () => {
      alive = false;
    };
  }, [db, id]);

  useLayoutEffect(() => {
    if (fields?.name) navigation.setOptions({ title: fields.name });
  }, [fields?.name, navigation]);

  async function save() {
    if (!fields || !id) return;
    if (calc.hasErrors) {
      Alert.alert(t.calculator.checkFields, t.calculator.checkFieldsBody);
      return;
    }
    setSaving(true);
    try {
      await saveProduct(db, fields, {
        existingId: id,
        isPremium,
        logHistory: settings.historyEnabled,
        untitledName: t.common.untitledProduct,
      });
      router.back();
    } catch (e) {
      Alert.alert(t.calculator.saveFailed, e instanceof Error ? e.message : t.common.unknownError);
    } finally {
      setSaving(false);
    }
  }

  if (missing) {
    return (
      <Screen>
        <EmptyState icon="alert-circle-outline" title={t.common.notFound} body="" />
      </Screen>
    );
  }
  if (!fields) {
    return (
      <Screen>
        <AppText tone="muted">{t.common.loading}</AppText>
      </Screen>
    );
  }

  return (
    <Screen
      footer={
        <View>
          <Button label={t.calculator.update} icon="checkmark" onPress={save} loading={saving} />
        </View>
      }
    >
      <SummaryTiles result={calc.result} currency={fields.currency} style={settings.numberStyle} />
      <ProductForm value={fields} onChange={setFields} errors={calc.errors} />
    </Screen>
  );
}
