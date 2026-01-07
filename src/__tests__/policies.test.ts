import { describe, it, expect } from 'vitest';
import { POLICIES } from '../config/policies';

describe('Regras de assinatura (POLICIES.signatures)', () => {
  it('retorna true quando count = 0', () => {
    expect(POLICIES.signatures.validate(0, 0)).toBe(true);
    expect(POLICIES.signatures.message(0, 0)).toBe('');
  });

  it('exige todos assinarem quando menor que amostragem', () => {
    expect(POLICIES.signatures.validate(2, 1)).toBe(false);
    expect(POLICIES.signatures.validate(2, 2)).toBe(true);
    expect(POLICIES.signatures.message(2, 1)).toContain('Todos precisam assinar');
  });

  it('exige no mínimo minForSampling para amostragem', () => {
    const min = POLICIES.signatures.minForSampling;
    expect(POLICIES.signatures.validate(10, min - 1)).toBe(false);
    expect(POLICIES.signatures.validate(10, min)).toBe(true);
    expect(POLICIES.signatures.message(10, min - 1)).toContain(`${min} precisam assinar`);
  });
});
