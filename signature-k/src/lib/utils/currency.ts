// Currency formatting utility

/**
 * Formats a number into Indian Rupees (INR)
 * @param amount The numerical amount
 * @returns Formatted string e.g. "₹ 1,50,000"
 */
export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}
