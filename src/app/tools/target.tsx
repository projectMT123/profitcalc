import { useMemo, useState } from 'react';
import { tryDecimal } from '../../domain/calc/decimal';
import { priceForTarget, type TargetKind } from '../../domain/calc/pricing';
import { formatMoney, formatPercent } from '../../domain/currency';
import { toCalcInput, validateFields } from '../../domain/product';
import { ToolSource } from '../../features/calculator/ToolSource';
import { useDraft, useSettings } from '../../state/AppContext';
import { AppText, Button, Card, NumberField, PremiumGate, ResultRow, Screen, Segmented, SwitchRow } from '../../ui/components';

export default function TargetPriceScreen() {
  const { draft, setDraft } = useDraft();
  const { settings } = useSettings();
  const style = settings.numberStyle;
  const [kind, setKind] = useState<TargetKind>('margin');
  const [target, setTarget] = useState('30');
  const [includeAds, setIncludeAds] = useState(true);
  const invalid = Object.keys(validateFields(draft)).length > 0;

  const t = tryDecimal(target);
  const targetError = !t ? 'Enter a number' : kind === 'margin' && t.gte(100) ? 'Margin must be below 100%' : undefined;

  const outcome = useMemo(() => {
    if (invalid || targetError || !t) return null;
    try {
      return priceForTarget(toCalcInput(draft), { kind, targetPercent: t.toString(), includeAdvertising: includeAds });
    } catch {
      return null;
    }
  }, [draft, invalid, kind, t, targetError, includeAds]);

  const money = (d: Parameters<typeof formatMoney>[0]) => formatMoney(d, draft.currency, { style });

  function applyPrice() {
    if (!outcome?.ok) return;
    const v = draft.priceIncludesVat ? outcome.value.listPriceGross : outcome.value.listPriceNet;
    setDraft({ ...draft, sellingPrice: v.toDecimalPlaces(2).toString() });
  }

  return (
    <Screen>
      <ToolSource fields={draft} style={style} invalid={invalid} />
      <PremiumGate feature="targetPrice">
        <Card title="Your target">
          <Segmented
            label="Target type"
            value={kind}
            onChange={setKind}
            options={[
              { value: 'margin', label: 'Profit margin' },
              { value: 'markup', label: 'Markup' },
            ]}
          />
          <NumberField label={kind === 'margin' ? 'Target margin' : 'Target markup'} value={target} onChangeText={setTarget} suffix="%" error={targetError} />
          <SwitchRow label="Cover advertising cost" value={includeAds} onChange={setIncludeAds} />
        </Card>
        {outcome && outcome.ok ? (
          <Card title="Price to charge">
            <ResultRow label="List price incl. VAT" value={money(outcome.value.listPriceGross)} emphasis />
            <ResultRow label="List price excl. VAT" value={money(outcome.value.listPriceNet)} />
            {outcome.value.listPriceNet.eq(outcome.value.netPrice) ? null : (
              <ResultRow label="After your discount (incl. VAT)" value={money(outcome.value.grossPrice)} />
            )}
            <ResultRow label="Resulting margin" value={formatPercent(outcome.value.marginRate, style)} />
            <AppText variant="caption" tone="muted">
              Includes all fees that grow with price, VAT and your current discount.
            </AppText>
            <Button label="Use this price in the calculator" variant="secondary" icon="arrow-undo-outline" onPress={applyPrice} />
          </Card>
        ) : outcome && !outcome.ok ? (
          <Card>
            <AppText tone="negative">
              {outcome.reason === 'discount-100'
                ? 'With a 100% discount no price can reach this target.'
                : 'This target cannot be reached: percentage fees plus the target take 100% or more of the price. Lower the target or the fees.'}
            </AppText>
          </Card>
        ) : null}
      </PremiumGate>
    </Screen>
  );
}
