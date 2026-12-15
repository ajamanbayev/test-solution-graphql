import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  AmountError,
  cmpMoney,
  formatMoney,
  parseAmount,
  toCents,
} from '../src/wallet/money.ts';

describe('money', () => {
  it('keeps two decimal places without binary rounding', () => {
    assert.equal(formatMoney('0.10'), '0.10');
    assert.equal(formatMoney('10'), '10.00');
    assert.equal(formatMoney('2500.10'), '2500.10');
    assert.equal(toCents('0.10') + toCents('0.20'), toCents('0.30'));
    assert.equal(cmpMoney('5408.18', '5408.19'), -1);
  });

  it('rejects zero, negatives, and a third decimal', () => {
    assert.equal(parseAmount('0.50'), '0.50');
    assert.throws(() => parseAmount('0'), AmountError);
    assert.throws(() => parseAmount('0.00'), AmountError);
    assert.throws(() => parseAmount('-1.00'), AmountError);
    assert.throws(() => parseAmount('1.234'), AmountError);
    assert.throws(() => parseAmount('01.00'), AmountError);
  });
});
