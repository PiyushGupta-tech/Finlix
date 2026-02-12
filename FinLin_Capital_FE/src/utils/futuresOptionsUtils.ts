/**
 * Utility functions for Futures and Options trading
 */

import type { ScripMasterEntry } from "@/services/scripMasterService";

/**
 * Format expiry date from YYYYMMDD to readable format (e.g., "25JAN24")
 */
export function formatExpiryDate(expiry: string): string {
  if (!expiry || expiry.length !== 8) {
    return expiry;
  }

  const year = expiry.substring(0, 4);
  const month = expiry.substring(4, 6);
  const day = expiry.substring(6, 8);

  const monthNames = [
    "JAN", "FEB", "MAR", "APR", "MAY", "JUN",
    "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"
  ];

  const monthIndex = parseInt(month, 10) - 1;
  const monthName = monthNames[monthIndex] || month;
  const shortYear = year.substring(2);

  return `${day}${monthName}${shortYear}`;
}

/**
 * Check if instrument is Futures
 */
export function isFutures(instrumentType: string): boolean {
  return instrumentType === "FUTSTK" || instrumentType === "FUTIDX";
}

/**
 * Check if instrument is Options
 */
export function isOptions(instrumentType: string): boolean {
  return instrumentType === "OPTSTK" || instrumentType === "OPTIDX";
}

/**
 * Get option type (CE or PE) from symbol
 * Options symbols typically end with CE or PE
 */
export function getOptionType(symbol: string): "CE" | "PE" | null {
  const upperSymbol = symbol.toUpperCase();
  if (upperSymbol.endsWith("CE")) {
    return "CE";
  }
  if (upperSymbol.endsWith("PE")) {
    return "PE";
  }
  return null;
}

/**
 * Format Futures contract display name
 * Example: "NIFTY 25JAN24" or "RELIANCE 25JAN24"
 */
export function formatFuturesName(scrip: ScripMasterEntry): string {
  const expiry = formatExpiryDate(scrip.expiry);
  const baseSymbol = scrip.symbol.replace(/\s*(FUT|FUTURES)$/i, "").trim();
  return `${baseSymbol} ${expiry}`;
}

/**
 * Format Options contract display name
 * Example: "NIFTY 25JAN24 22000 CE" or "NIFTY 25JAN24 22000 PE"
 */
export function formatOptionsName(scrip: ScripMasterEntry): string {
  const expiry = formatExpiryDate(scrip.expiry);
  const strike = scrip.strike ? (parseFloat(scrip.strike) / 100).toLocaleString() : "";
  const optionType = getOptionType(scrip.symbol) || "CE";
  
  // Remove CE/PE and expiry from symbol to get base
  const baseSymbol = scrip.symbol
    .replace(/\s*(CE|PE)$/i, "")
    .replace(/\s*\d{2}[A-Z]{3}\d{2}/i, "") // Remove expiry pattern
    .trim();

  return `${baseSymbol} ${expiry} ${strike} ${optionType}`;
}

/**
 * Format contract name based on instrument type
 */
export function formatContractName(scrip: ScripMasterEntry): string {
  if (isFutures(scrip.instrumenttype)) {
    return formatFuturesName(scrip);
  }
  if (isOptions(scrip.instrumenttype)) {
    return formatOptionsName(scrip);
  }
  return scrip.symbol;
}

/**
 * Get lot size from scrip
 */
export function getLotSize(scrip: ScripMasterEntry | null): number {
  if (!scrip || !scrip.lotsize) {
    return 1; // Default to 1 for equity
  }
  return parseInt(scrip.lotsize, 10) || 1;
}

/**
 * Calculate total quantity for F&O (lots × lot size)
 */
export function calculateFOTotalQuantity(lots: number, lotSize: number): number {
  return lots * lotSize;
}

/**
 * Calculate total cost for F&O (lots × lot size × price)
 */
export function calculateFOTotalCost(lots: number, lotSize: number, price: number): number {
  return lots * lotSize * price;
}

/**
 * Group F&O contracts by underlying and expiry for better organization
 */
export function groupFOContracts(
  contracts: ScripMasterEntry[],
  groupBy: "expiry" | "underlying" = "expiry"
): Map<string, ScripMasterEntry[]> {
  const grouped = new Map<string, ScripMasterEntry[]>();

  for (const contract of contracts) {
    let key: string;

    if (groupBy === "expiry") {
      key = formatExpiryDate(contract.expiry);
    } else {
      // Extract underlying symbol (remove expiry, strike, CE/PE)
      key = contract.symbol
        .replace(/\s*\d{2}[A-Z]{3}\d{2}/i, "") // Remove expiry
        .replace(/\s*\d+\.?\d*/g, "") // Remove strike
        .replace(/\s*(CE|PE)$/i, "") // Remove option type
        .trim();
    }

    if (!grouped.has(key)) {
      grouped.set(key, []);
    }
    grouped.get(key)!.push(contract);
  }

  return grouped;
}


