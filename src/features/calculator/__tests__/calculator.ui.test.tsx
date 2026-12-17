import { fireEvent, render, screen } from '@testing-library/react-native';
import { useState } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { emptyProductFields, type ProductFields } from '../../../domain/product';
import { ProductForm } from '../ProductForm';
import { ResultsBreakdown, SummaryTiles } from '../ResultsPanel';
import { useCalculation } from '../useCalculation';

function Harness({ premium = false }: { premium?: boolean }) {
  const [fields, setFields] = useState<ProductFields>(emptyProductFields());
  const { result, errors } = useCalculation(fields);
  return (
    <SafeAreaProvider initialMetrics={{ frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } }}>
      <SummaryTiles result={result} currency={fields.currency} style="comma" />
      <ProductForm value={fields} onChange={setFields} errors={errors} />
      {result ? <ResultsBreakdown result={result} currency={fields.currency} style="comma" isPremium={premium} /> : null}
    </SafeAreaProvider>
  );
}

describe('calculator UI', () => {
  it('updates profit and margin live as the user types', async () => {
    await render(<Harness />);
    await fireEvent.changeText(screen.getByTestId('field-sellingPrice'), '1180');
    await fireEvent.changeText(screen.getByTestId('field-productCost'), '600');
    // 1180 incl. 18% VAT → 1000 net − 600 = 400 profit, 40% margin
    expect(screen.getByLabelText('Profit per unit: 400,00 ден')).toBeTruthy();
    expect(screen.getByLabelText('Margin: 40,0%')).toBeTruthy();
  });

  it('accepts comma decimals and strips letters', async () => {
    await render(<Harness />);
    await fireEvent.changeText(screen.getByTestId('field-sellingPrice'), '11a8,0');
    expect(screen.getByTestId('field-sellingPrice').props.value).toBe('118,0');
  });

  it('shows a field error for an impossible percentage', async () => {
    await render(<Harness />);
    await fireEvent.changeText(screen.getByTestId('field-marketplaceFeePercent'), '150');
    expect(screen.getByText('Must be between 0 and 100')).toBeTruthy();
  });

  it('hides ROAS metrics for free users and shows them for premium', async () => {
    const { unmount } = await render(<Harness />);
    await fireEvent.changeText(screen.getByTestId('field-sellingPrice'), '118');
    await fireEvent.changeText(screen.getByTestId('field-productCost'), '50');
    expect(screen.getByLabelText('Break-even ROAS: •••')).toBeTruthy();
    await unmount();
    await render(<Harness premium />);
    await fireEvent.changeText(screen.getByTestId('field-sellingPrice'), '118');
    await fireEvent.changeText(screen.getByTestId('field-productCost'), '50');
    expect(screen.getByLabelText('Break-even ROAS: 2,36×')).toBeTruthy();
  });
});
