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
import { spacing } from '../../ui/theme';

interface Props {
  value: ProductFields;
  onChange: (next: ProductFields) => void;
  errors: FieldErrors;
  showIdentity?: boolean;
}

const currencyOptions = CURRENCIES.map((c) => ({ value: c.code, label: `${c.code} · ${c.symbol}`, description: c.name }));

export function ProductForm({ value, onChange, errors, showIdentity = true }: Props) {
  const [currencyOpen, setCurrencyOpen] = useState(false);
  const currency = getCurrency(value.currency);
  const set = <K extends keyof ProductFields>(key: K, v: ProductFields[K]) => onChange({ ...value, [key]: v });

  const money = (key: NumericField, label: string, hint?: string) => (
    <NumberField
      label={label}
      value={value[key]}
      onChangeText={(t) => set(key, t)}
      error={errors[key]}
      hint={hint}
      suffix={currency.symbol}
      testID={`field-${key}`}
    />
  );
  const percent = (key: NumericField, label: string, hint?: string) => (
    <NumberField
      label={label}
      value={value[key]}
      onChangeText={(t) => set(key, t)}
      error={errors[key]}
      hint={hint}
      suffix="%"
      testID={`field-${key}`}
    />
  );

  return (
    <View style={styles.stack}>
      {showIdentity ? (
        <Card title="Product">
          <TextField label="Name" value={value.name} onChangeText={(t) => set('name', t)} maxLength={120} placeholder="e.g. Ceramic mug" />
          <TextField label="SKU (optional)" value={value.sku} onChangeText={(t) => set('sku', t)} maxLength={64} />
        </Card>
      ) : null}

      <Card title="Selling price">
        <ListRow
          title="Currency"
          subtitle={`${currency.code} · ${currency.name}`}
          icon="cash-outline"
          onPress={() => setCurrencyOpen(true)}
          accessibilityHint="Opens the currency list"
        />
        <View style={styles.row}>
          {money('sellingPrice', 'Selling price')}
          {percent('vatRatePercent', 'VAT rate')}
        </View>
        <SwitchRow
          label="Price includes VAT"
          description={value.priceIncludesVat ? 'The price above is what the customer pays.' : 'VAT will be added on top of the price above.'}
          value={value.priceIncludesVat}
          onChange={(v) => set('priceIncludesVat', v)}
        />
        {percent('discountPercent', 'Discount', 'Applied to the selling price.')}
      </Card>

      <Card title="Costs per unit" subtitle="Enter costs without reclaimable VAT.">
        <View style={styles.row}>
          {money('productCost', 'Product cost')}
          {money('shippingCost', 'Shipping')}
        </View>
        <View style={styles.row}>
          {money('packagingCost', 'Packaging')}
          {money('advertisingCost', 'Advertising', 'Ad spend per sale')}
        </View>
        {money('otherCosts', 'Other costs')}
      </Card>

      <Card title="Fees and commissions">
        <AppText variant="label" tone="muted">
          Marketplace commission
        </AppText>
        <View style={styles.row}>
          {percent('marketplaceFeePercent', 'Percentage')}
          {money('marketplaceFeeFixed', 'Fixed per order')}
        </View>
        <AppText variant="label" tone="muted">
          Payment / transaction fee
        </AppText>
        <View style={styles.row}>
          {percent('paymentFeePercent', 'Percentage')}
          {money('paymentFeeFixed', 'Fixed per order')}
        </View>
        <Segmented
          label="Percentage fees are charged on"
          value={value.feeBase}
          onChange={(v) => set('feeBase', v)}
          options={[
            { value: 'gross', label: 'Price incl. VAT' },
            { value: 'net', label: 'Price excl. VAT' },
          ]}
        />
      </Card>

      {showIdentity ? (
        <Card title="Notes">
          <TextField label="Notes (optional)" value={value.notes} onChangeText={(t) => set('notes', t)} multiline maxLength={1000} />
        </Card>
      ) : null}

      <OptionSheet
        visible={currencyOpen}
        title="Currency"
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
