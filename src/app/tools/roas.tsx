import { useMemo, useState } from 'react';
import { tryDecimal } from '../../domain/calc/decimal';
import { analyzeRoas } from '../../domain/calc/roas';
import { formatMoney, formatPercent, formatRatio } from '../../domain/currency';
import { toCalcInput, validateFields } from '../../domain/product';
import { ToolSource } from '../../features/calculator/ToolSource';
import { useDraft, useSettings, useT } from '../../state/AppContext';
import { AppText, Card, NumberField, PremiumGate, ResultRow, Screen, toneFor } from '../../ui/components';

export default function RoasScreen() {
  const { draft } = useDraft();
  const t = useT();
  const R = t.roas;
  const { settings } = useSettings();
  const style = settings.numberStyle;
  const [targetMargin, setTargetMargin] = useState('10');
  const invalid = Object.keys(validateFields(draft)).length > 0;
  const tm = tryDecimal(targetMargin);
  const tmError = !tm || tm.gte(100) ? R.marginBelow100 : undefined;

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
            <Card title={R.contribution} subtitle={R.contributionSub}>
              <ResultRow
                label={R.revenuePerSale}
                value={money(analysis.revenuePerSale)}
                hint={settings.roasBasis === 'gross' ? t.settings.inclVat : t.settings.exclVat}
              />
              <ResultRow label={R.contributionPerSale} value={money(analysis.contributionPerSale)} tone={toneFor(analysis.contributionPerSale)} emphasis />
              <ResultRow label={R.contributionRatio} value={formatPercent(contributionRatio, style)} hint={R.contributionRatioHint} />
            </Card>
            <Card title={R.breakEven}>
              <ResultRow label={t.results.breakEvenRoas} value={formatRatio(analysis.breakEvenRoas, style)} emphasis />
              <ResultRow label={t.results.breakEvenAcos} value={formatPercent(analysis.breakEvenAcos, style)} />
              <ResultRow label={R.maxCpa} value={analysis.breakEvenCpa ? money(analysis.breakEvenCpa) : '—'} />
              {!analysis.breakEvenRoas ? (
                <AppText tone="negative">{R.lossBeforeAds}</AppText>
              ) : null}
            </Card>
            <Card title={R.profitTarget}>
              <NumberField label={R.desiredMargin} value={targetMargin} onChangeText={setTargetMargin} suffix="%" error={tmError} />
              <ResultRow label={R.targetRoas} value={formatRatio(analysis.targetRoas, style)} emphasis />
              <ResultRow label={R.maxAdSpend} value={analysis.targetCpa ? money(analysis.targetCpa) : '—'} />
              {analysis.breakEvenRoas && !analysis.targetRoas ? (
                <AppText variant="caption" tone="negative">
                  {R.tooSmall}
                </AppText>
              ) : null}
            </Card>
          </>
        ) : null}
      </PremiumGate>
    </Screen>
  );
}
