export function calculateBMI(
  weightKg: number,
  heightCm: number,
): number | null {
  if (
    !Number.isFinite(weightKg) ||
    !Number.isFinite(heightCm) ||
    weightKg <= 0 ||
    heightCm <= 0
  ) {
    return null;
  }

  const heightMetres = heightCm / 100;
  const bmi = weightKg / heightMetres ** 2;

  return Math.round(bmi * 10) / 10;
}
