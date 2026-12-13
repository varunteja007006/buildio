export const HOUSIE_INTERVALS = [30, 90, 150, 210] as const;

export function validateHousieNumbers(numbers: number[]) {
  if (
    numbers.length > 100 ||
    numbers.some(
      (number) => !Number.isInteger(number) || number < 1 || number > 100,
    ) ||
    new Set(numbers).size !== numbers.length
  ) {
    throw new Error("Called numbers must be unique integers from 1 to 100");
  }
}

export function drawHousieNumber(numbers: number[]) {
  const remaining = Array.from({ length: 100 }, (_, index) => index + 1).filter(
    (number) => !numbers.includes(number),
  );
  const next = remaining[Math.floor(Math.random() * remaining.length)];
  return next === undefined ? numbers : [...numbers, next];
}
