import { calculateBMI } from '@/lib/bmi';

describe('calculateBMI', () => {
  it('calculates BMI from weight and height', () => {
    expect(calculateBMI(70, 175)).toBe(22.9);
  });

  it('rejects zero height', () => {
    expect(calculateBMI(70, 0)).toBeNull();
  });

  it('rejects negative weight', () => {
    expect(calculateBMI(-70, 175)).toBeNull();
  });

  it('rejects invalid numbers', () => {
    expect(calculateBMI(NaN, 175)).toBeNull();
  });

  it('rejects infinite values', () => {
    expect(calculateBMI(70, Infinity)).toBeNull();
  });
});
