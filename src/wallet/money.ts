export class AmountError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AmountError';
  }
}

const POSITIVE_AMOUNT = /^(?:0|[1-9]\d{0,16})(?:\.\d{1,2})?$/;

export function formatMoney(value: string): string {
  const trimmed = value.trim();
  const negative = trimmed.startsWith('-');
  const unsigned = negative ? trimmed.slice(1) : trimmed;
  if (!/^\d+(\.\d+)?$/.test(unsigned)) {
    throw new Error(`Cannot format amount ${value}`);
  }
  const [wholeRaw, fraction = ''] = unsigned.split('.');
  if (fraction.length > 2 && /[1-9]/.test(fraction.slice(2))) {
    throw new Error(`Amount has more than 2 decimal places: ${value}`);
  }
  const whole = wholeRaw.replace(/^0+(?=\d)/, '');
  const frac = (fraction + '00').slice(0, 2);
  const body = `${whole}.${frac}`;
  return negative ? `-${body}` : body;
}

export function parseAmount(value: string): string {
  const trimmed = value.trim();
  if (!POSITIVE_AMOUNT.test(trimmed)) {
    throw new AmountError(
      'Amount must be a positive number with at most 2 decimal places',
    );
  }
  const formatted = formatMoney(trimmed);
  if (formatted === '0.00') {
    throw new AmountError('Amount must be greater than zero');
  }
  return formatted;
}

export function toCents(value: string): bigint {
  const formatted = formatMoney(value);
  const negative = formatted.startsWith('-');
  const [whole, frac] = (negative ? formatted.slice(1) : formatted).split('.');
  const cents = BigInt(whole) * 100n + BigInt(frac);
  return negative ? -cents : cents;
}

export function fromCents(cents: bigint): string {
  const negative = cents < 0n;
  const absolute = negative ? -cents : cents;
  const whole = absolute / 100n;
  const frac = (absolute % 100n).toString().padStart(2, '0');
  return `${negative ? '-' : ''}${whole.toString()}.${frac}`;
}

export function cmpMoney(left: string, right: string): number {
  const delta = toCents(left) - toCents(right);
  if (delta < 0n) return -1;
  if (delta > 0n) return 1;
  return 0;
}
