/**
 * Utility functions for number formatting
 */

/**
 * Format a number to Indian locale with exactly 2 decimal places
 * @param value - The number to format
 * @param includeDecimals - Whether to include decimal places (default: true)
 * @returns Formatted string
 */
export function formatCurrency(value: number, includeDecimals: boolean = true): string {
  if (includeDecimals) {
    return value.toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  }
  return value.toLocaleString("en-IN", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  });
}

/**
 * Format a percentage to 2 decimal places
 * @param value - The percentage value
 * @returns Formatted string with % sign
 */
export function formatPercentage(value: number): string {
  return `${value.toFixed(2)}%`;
}

/**
 * Format a number to 2 decimal places without locale
 * @param value - The number to format
 * @returns Formatted string
 */
export function formatDecimal(value: number): string {
  return value.toFixed(2);
}

/**
 * Format currency with rupee symbol
 * @param value - The number to format
 * @param includeDecimals - Whether to include decimal places (default: true)
 * @returns Formatted string with ₹ symbol
 */
export function formatRupees(value: number, includeDecimals: boolean = true): string {
  return `₹${formatCurrency(value, includeDecimals)}`;
}

/**
 * Parse a number and ensure it has max 2 decimal places
 * @param value - The number to parse
 * @returns Number with max 2 decimal places
 */
export function parseDecimal(value: number): number {
  return Math.round(value * 100) / 100;
}










