import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { CURRENCIES, getCurrency } from '../../domain/currency';
import type { FieldErrors, NumericField, ProductFields } from '../../domain/product';
import {
  AppText,
  Card,
  ListRow,
  NumberField,
  OptionSheet,
  Segmented,
  SwitchRow,
  TextField,
} from '../../ui/components';
import { currencyName, errorText } from '../../i18n';
import { useT } from '../../state/AppContext';
import { spacing } from '../../ui/theme';

interface Props {
  value: ProductFields;
  onChange: (next: ProductFields) => void;
  errors: FieldErrors;
  showIdentity?: boolean;
}


export function ProductForm({ value, onChange, errors, showIdentity = true }: Props) {
  const t = useT();
  const f = t.form;
  const [currencyOpen, setCurrencyOpen] = useState(false);
  const currencyOptions = CURRENCIES.map((c) => ({
    value: c.code,
    label: `${c.code} · ${c.symbol}`,
    description: currencyName(t, c.code, c.name),
  }));
  const currency = getCurrency(value.currency);
  const set = <K extends keyof ProductFields>(key: K, v: ProductFields[K]) => onChange({ ...value, [key]: v });

  const money = (key: NumericField, label: string, hint?: string) => (
    <NumberField
      label={label}
      value={value[key]}
      onChangeText={(v) => set(key, v)}
      error={errorText(t, errors[key])}
      hint={hint}
      suffix={currency.symbol}
      testID={`field-${key}`}
    />
  );
  const percent = (key: NumericField, label: string, hint?: string) => (
    <NumberField
      label={label}
      value={value[key]}
      onChangeText={(v) => set(key, v)}
      error={errorText(t, errors[key])}
      hint={hint}
      suffix="%"
      testID={`field-${key}`}
    />
  );

  return (
    <View style={styles.stack}>
      {showIdentity ? (
        <Card title={f.product}>
          <TextField label={f.name} value={value.name} onChangeText={(v) => set('name', v)} maxLength={120} placeholder={f.namePlaceholder} />
          <TextField label={f.sku} value={value.sku} onChangeText={(v) => set('sku', v)} maxLength={64} />
        </Card>
      ) : null}

      <Card title={f.sellingPriceCard}>
        <ListRow
          title={f.currency}
          subtitle={`${currency.code} · ${currencyName(t, currency.code, currency.name)}`}
          icon="cash-outline"
          onPress={() => setCurrencyOpen(true)}
          accessibilityHint={f.openCurrencies}
        />
        <View style={styles.row}>
          {money('sellingPrice', f.sellingPrice)}
          {percent('vatRatePercent', f.vatRate)}
        </View>
        <SwitchRow
          label={f.priceIncludesVat}
          description={value.priceIncludesVat ? f.priceIncludesVatOn : f.priceIncludesVatOff}
          value={value.priceIncludesVat}
          onChange={(v) => set('priceIncludesVat', v)}
        />
        {percent('discountPercent', f.discount, f.discountHint)}
      </Card>

      <Card title={f.costs} subtitle={f.costsHint}>
        <View style={styles.row}>
          {money('productCost', f.productCost)}
          {money('shippingCost', f.shipping)}
        </View>
        <View style={styles.row}>
          {money('packagingCost', f.packaging)}
          {money('advertisingCost', f.advertising, f.advertisingHint)}
        </View>
        {money('otherCosts', f.otherCosts)}
      </Card>

      <Card title={f.fees}>
        <AppText variant="label" tone="muted">
          {f.marketplaceCommission}
        </AppText>
        <View style={styles.row}>
          {percent('marketplaceFeePercent', f.percentage)}
          {money('marketplaceFeeFixed', f.fixedPerOrder)}
        </View>
        <AppText variant="label" tone="muted">
          {f.paymentFee}
        </AppText>
        <View style={styles.row}>
          {percent('paymentFeePercent', f.percentage)}
          {money('paymentFeeFixed', f.fixedPerOrder)}
        </View>
        <Segmented
          label={f.feesChargedOn}
          value={value.feeBase}
          onChange={(v) => set('feeBase', v)}
          options={[
            { value: 'gross', label: f.priceInclVat },
            { value: 'net', label: f.priceExclVat },
          ]}
        />
      </Card>

      {showIdentity ? (
        <Card title={f.notes}>
          <TextField label={f.notesOptional} value={value.notes} onChangeText={(v) => set('notes', v)} multiline maxLength={1000} />
        </Card>
      ) : null}

      <OptionSheet
        visible={currencyOpen}
        title={f.currency}
        options={currencyOptions}
        selected={value.currency}
        onSelect={(code) => set('currency', code)}
        onClose={() => setCurrencyOpen(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: spacing.lg },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
});
