import { describe, expect, it } from 'vitest';
import { formatCurrency, formatPercent, setFormatDefaults, toDateInputValue } from '@/lib/format';

describe('format helpers', () => {
  it('formats INR by default with the Indian grouping system', () => {
    setFormatDefaults('INR', 'en-IN');
    const output = formatCurrency(1500000);
    expect(output).toContain('15,00,000');
  });

  it('switches currency when workspace settings change', () => {
    setFormatDefaults('USD', 'en-US');
    expect(formatCurrency(1200)).toContain('1,200');
    setFormatDefaults('INR', 'en-IN');
  });

  it('formats percentages without trailing zeros', () => {
    expect(formatPercent(12.5)).toBe('12.5%');
    expect(formatPercent(50)).toBe('50%');
  });

  it('converts ISO timestamps to date input values', () => {
    expect(toDateInputValue('2026-03-04T10:20:30.000Z')).toBe('2026-03-04');
    expect(toDateInputValue(null)).toBe('');
  });
});
