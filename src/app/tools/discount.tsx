import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { tryDecimal } from '../../domain/calc/decimal';
import { DEFAULT_DISCOUNT_STEPS, simulateDiscounts } from '../../domain/calc/discount';
import { formatMoney, formatNumber, formatPercent } from '../../domain/currency';
import { toCalcInput, validateFields } from '../../domain/product';
import { ToolSource } from '../../features/calculator/ToolSource';
import { useDraft, useSettings } from '../../state/AppContext';
import { AppText, Card, Divider, NumberField, PremiumGate, ResultRow, Screen, toneFor } from '../../ui/components';
import { spacing } from '../../ui/theme';

export default function DiscountScreen() {
  const { draft } = useDraft();
  const { settings } = useSettings();
  const style = settings.numberStyle;
  const [custom, setCustom] = useState('');
  const invalid = Object.keys(validateFields(draft)).length > 0;

  const customDecimal = tryDecimal(custom);
  const customError = custom && (!customDecimal || customDecimal.gt(100)) ? 'Enter 0 to 100' : undefined;

  const sim = useMemo(() => {
    if (invalid) return null;
    const steps: (string | number)[] = [...DEFAULT_DISCOUNT_STEPS];
    if (custom && !customError && customDecimal) steps.unshift(customDecimal.toString());
    try {
      return simulateDiscounts(toCalcInput(draft), steps);
    } catch {
      return null;
    }
  }, [draft, invalid, custom, customError, customDecimal]);

  const money = (d: Parameters<typeof formatMoney>[0]) => formatMoney(d, draft.currency, { style });

  return (
    <Screen>
      <ToolSource fields={draft} style={style} invalid={invalid} />
      <PremiumGate feature="discountSimulator">
        {sim ? (
          <>
            <Card title="Without discount">
              <ResultRow label="Profit per unit" value={money(sim.base.profit)} tone={toneFor(sim.base.profit)} emphasis />
              <ResultRow label="Margin" value={formatPercent(sim.base.margin, style)} />
              <ResultRow
                label="Maximum discount before a loss"
                value={sim.maxBreakEvenDiscountPercent ? `${formatNumber(sim.maxBreakEvenDiscountPercent, 1, style)}%` : 'Already at a loss'}
              />
            </Card>
            <NumberField label="Try a discount" value={custom} onChangeText={setCustom} suffix="%" error={customError} />
            <Card title="Discount scenarios" subtitle="Sales lift = extra units needed to earn the same total profit.">
              {sim.scenarios.map((s, i) => (
                <View key={`${s.discountPercent.toString()}-${i}`} style={styles.scenario}>
                  {i > 0 ? <Divider /> : null}
                  <View style={styles.scenarioHead}>
                    <AppText variant="heading">−{formatNumber(s.discountPercent, 1, style)}%</AppText>
                    <AppText variant="heading" tone={toneFor(s.result.profit)}>
                      {money(s.result.profit)}
                    </AppText>
                  </View>
                  <ResultRow label="Customer pays" value={money(s.result.grossRevenue)} />
                  <ResultRow label="Margin" value={formatPercent(s.result.margin, style)} />
                  <ResultRow
                    label="Sales lift needed"
                    value={
                      s.requiredVolumeIncrease
                        ? `+${formatPercent(s.requiredVolumeIncrease, style, 0)}`
                        : s.causesLoss || s.result.profit.lte(0)
                          ? 'Loss on every sale'
                          : '—'
                    }
                    tone={s.causesLoss ? 'negative' : 'default'}
                  />
                </View>
              ))}
            </Card>
          </>
        ) : null}
      </PremiumGate>
    </Screen>
  );
}

const styles = StyleSheet.create({
  scenario: { gap: spacing.xs },
  scenarioHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingTop: spacing.sm },
});
