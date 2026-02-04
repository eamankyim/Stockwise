/**
 * Currency utility functions for formatting Cedi (₵)
 */

/**
 * Format a number as Cedi currency
 * @param {number} amount - The amount to format
 * @param {number} decimals - Number of decimal places (default: 2)
 * @returns {string} Formatted currency string (e.g., "₵123.45")
 */
export const formatCedi = (amount, decimals = 2) => {
  if (amount === null || amount === undefined || isNaN(amount)) {
    return '₵0.00'
  }
  return `₵${Number(amount).toFixed(decimals)}`
}

/**
 * Format a number as Cedi currency without the symbol (for display with separate icon)
 * @param {number} amount - The amount to format
 * @param {number} decimals - Number of decimal places (default: 2)
 * @returns {string} Formatted number string (e.g., "123.45")
 */
export const formatCediAmount = (amount, decimals = 2) => {
  if (amount === null || amount === undefined || isNaN(amount)) {
    return '0.00'
  }
  return Number(amount).toFixed(decimals)
}
