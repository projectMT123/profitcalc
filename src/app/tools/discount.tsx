import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { tryDecimal } from '../../domain/calc/decimal';
import { DEFAULT_DISCOUNT_STEPS, simulateDiscounts } from '../../domain/calc/discount';
import { formatMoney, formatNumber, formatPercent } from '../../domain/currency';
import { toCalcInput, validateFields } from '../../domain/product';
import { ToolSource } from '../../features/calculator/ToolSource';
import { useDraft, useSettings, useT } from '../../state/AppContext';
import { AppText, Card, Divider, NumberField, PremiumGate, ResultRow, Screen, toneFor } from '../../ui/components';
import { spacing } from '../../ui/theme';

export default function DiscountScreen() {
  const { draft } = useDraft();
  const t = useT();
  const D = t.discount;
  const { settings } = useSettings();
  const style = settings.numberStyle;
  const [custom, setCustom] = useState('');
  const invalid = Object.keys(validateFields(draft)).length > 0;

  const customDecimal = tryDecimal(custom);
  const customError = custom && (!customDecimal || customDecimal.gt(100)) ? D.range : undefined;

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
            <Card title={D.without}>
              <ResultRow label={t.results.profitPerUnit} value={money(sim.base.profit)} tone={toneFor(sim.base.profit)} emphasis />
              <ResultRow label={t.common.margin} value={formatPercent(sim.base.margin, style)} />
              <ResultRow
                label={D.maxBeforeLoss}
                value={sim.maxBreakEvenDiscountPercent ? `${formatNumber(sim.maxBreakEvenDiscountPercent, 1, style)}%` : D.alreadyLoss}
              />
            </Card>
            <NumberField label={D.tryDiscount} value={custom} onChangeText={setCustom} suffix="%" error={customError} />
            <Card title={D.scenarios} subtitle={D.scenariosSub}>
              {sim.scenarios.map((s, i) => (
                <View key={`${s.discountPercent.toString()}-${i}`} style={styles.scenario}>
                  {i > 0 ? <Divider /> : null}
                  <View style={styles.scenarioHead}>
                    <AppText variant="heading">−{formatNumber(s.discountPercent, 1, style)}%</AppText>
                    <AppText variant="heading" tone={toneFor(s.result.profit)}>
                      {money(s.result.profit)}
                    </AppText>
                  </View>
                  <ResultRow label={D.customerPays} value={money(s.result.grossRevenue)} />
                  <ResultRow label={t.common.margin} value={formatPercent(s.result.margin, style)} />
                  <ResultRow
                    label={D.liftNeeded}
                    value={
                      s.requiredVolumeIncrease
                        ? `+${formatPercent(s.requiredVolumeIncrease, style, 0)}`
                        : s.causesLoss || s.result.profit.lte(0)
                          ? D.lossEverySale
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
