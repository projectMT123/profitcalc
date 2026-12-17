import { useMemo, useState } from 'react';
import { tryDecimal } from '../../domain/calc/decimal';
import { priceForTarget, type TargetKind } from '../../domain/calc/pricing';
import { formatMoney, formatPercent } from '../../domain/currency';
import { toCalcInput, validateFields } from '../../domain/product';
import { ToolSource } from '../../features/calculator/ToolSource';
import { useDraft, useSettings, useT } from '../../state/AppContext';
import { AppText, Button, Card, NumberField, PremiumGate, ResultRow, Screen, Segmented, SwitchRow } from '../../ui/components';

export default function TargetPriceScreen() {
  const { draft, setDraft } = useDraft();
  const t = useT();
  const T = t.target;
  const { settings } = useSettings();
  const style = settings.numberStyle;
  const [kind, setKind] = useState<TargetKind>('margin');
  const [target, setTarget] = useState('30');
  const [includeAds, setIncludeAds] = useState(true);
  const invalid = Object.keys(validateFields(draft)).length > 0;

  const tv = tryDecimal(target);
  const targetError = !tv ? T.enterNumber : kind === 'margin' && tv.gte(100) ? T.marginBelow100 : undefined;

  const outcome = useMemo(() => {
    if (invalid || targetError || !tv) return null;
    try {
      return priceForTarget(toCalcInput(draft), { kind, targetPercent: tv.toString(), includeAdvertising: includeAds });
    } catch {
      return null;
    }
  }, [draft, invalid, kind, tv, targetError, includeAds]);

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
        <Card title={T.yourTarget}>
          <Segmented
            label={T.type}
            value={kind}
            onChange={setKind}
            options={[
              { value: 'margin', label: T.margin },
              { value: 'markup', label: T.markup },
            ]}
          />
          <NumberField label={kind === 'margin' ? T.targetMargin : T.targetMarkup} value={target} onChangeText={setTarget} suffix="%" error={targetError} />
          <SwitchRow label={T.coverAds} value={includeAds} onChange={setIncludeAds} />
        </Card>
        {outcome && outcome.ok ? (
          <Card title={T.priceToCharge}>
            <ResultRow label={T.listGross} value={money(outcome.value.listPriceGross)} emphasis />
            <ResultRow label={T.listNet} value={money(outcome.value.listPriceNet)} />
            {outcome.value.listPriceNet.eq(outcome.value.netPrice) ? null : (
              <ResultRow label={T.afterDiscount} value={money(outcome.value.grossPrice)} />
            )}
            <ResultRow label={T.resultingMargin} value={formatPercent(outcome.value.marginRate, style)} />
            <AppText variant="caption" tone="muted">
              {T.includesNote}
            </AppText>
            <Button label={T.usePrice} variant="secondary" icon="arrow-undo-outline" onPress={applyPrice} />
          </Card>
        ) : outcome && !outcome.ok ? (
          <Card>
            <AppText tone="negative">
              {outcome.reason === 'discount-100'
                ? T.discount100
                : T.unreachable}
            </AppText>
          </Card>
        ) : null}
      </PremiumGate>
    </Screen>
  );
}
