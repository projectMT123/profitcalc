import { useMemo, useState } from 'react';
import { tryDecimal } from '../../domain/calc/decimal';
import { analyzeRoas } from '../../domain/calc/roas';
import { formatMoney, formatPercent, formatRatio } from '../../domain/currency';
import { toCalcInput, validateFields } from '../../domain/product';
import { ToolSource } from '../../features/calculator/ToolSource';
import { useDraft, useSettings } from '../../state/AppContext';
import { AppText, Card, NumberField, PremiumGate, ResultRow, Screen, toneFor } from '../../ui/components';

export default function RoasScreen() {
  const { draft } = useDraft();
  const { settings } = useSettings();
  const style = settings.numberStyle;
  const [targetMargin, setTargetMargin] = useState('10');
  const invalid = Object.keys(validateFields(draft)).length > 0;
  const tm = tryDecimal(targetMargin);
  const tmError = !tm || tm.gte(100) ? 'Enter a margin below 100%' : undefined;

  const analysis = useMemo(() => {
    if (invalid || tmError || !tm) return null;
    try {
      return analyzeRoas(toCalcInput(draft), { targetMarginPercent: tm.toString(), revenueBasis: settings.roasBasis });
    } catch {
      return null;
    }
  }, [draft, invalid, tm, tmError, settings.roasBasis]);

  const money = (d: Parameters<typeof formatMoney>[0]) => formatMoney(d, draft.currency, { style });
  const contributionRatio =
    analysis && !analysis.revenuePerSale.isZero()
      ? analysis.contributionPerSale.div(analysis.revenuePerSale)
      : null;

  return (
    <Screen>
      <ToolSource fields={draft} style={style} invalid={invalid} />
      <PremiumGate feature="roas">
        {analysis ? (
          <>
            <Card title="Contribution margin" subtitle="What each sale leaves to pay for advertising and profit.">
              <ResultRow label="Revenue per sale" value={money(analysis.revenuePerSale)} hint={settings.roasBasis === 'gross' ? 'Incl. VAT' : 'Excl. VAT'} />
              <ResultRow label="Contribution per sale" value={money(analysis.contributionPerSale)} tone={toneFor(analysis.contributionPerSale)} emphasis />
              <ResultRow label="Contribution ratio" value={formatPercent(contributionRatio, style)} hint="Of revenue used for ROAS" />
            </Card>
            <Card title="Break-even">
              <ResultRow label="Break-even ROAS" value={formatRatio(analysis.breakEvenRoas, style)} emphasis />
              <ResultRow label="Break-even ACoS" value={formatPercent(analysis.breakEvenAcos, style)} />
              <ResultRow label="Max cost per acquisition" value={analysis.breakEvenCpa ? money(analysis.breakEvenCpa) : '—'} />
              {!analysis.breakEvenRoas ? (
                <AppText tone="negative">This product loses money before advertising, so no ROAS can break even.</AppText>
              ) : null}
            </Card>
            <Card title="Profit target">
              <NumberField label="Desired profit margin after ads" value={targetMargin} onChangeText={setTargetMargin} suffix="%" error={tmError} />
              <ResultRow label="Target ROAS" value={formatRatio(analysis.targetRoas, style)} emphasis />
              <ResultRow label="Max ad spend per sale" value={analysis.targetCpa ? money(analysis.targetCpa) : '—'} />
              {analysis.breakEvenRoas && !analysis.targetRoas ? (
                <AppText variant="caption" tone="negative">
                  The contribution margin is too small to keep this profit margin with any ad spend.
                </AppText>
              ) : null}
            </Card>
          </>
        ) : null}
      </PremiumGate>
    </Screen>
  );
}
