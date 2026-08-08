export function generateOrderCode(lastCode: string | null): string {
  if (!lastCode) {
    return 'SKM1001';
  }
  const numericPart = parseInt(lastCode.replace('SKM', ''), 10);
  if (isNaN(numericPart)) {
    return 'SKM1001';
  }
  return `SKM${numericPart + 1}`;
}
