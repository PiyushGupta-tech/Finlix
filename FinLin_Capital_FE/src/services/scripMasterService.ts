/**
 * Service to fetch and manage AngelOne Scrip Master data
 * Source: https://margincalculator.angelone.in/OpenAPI_File/files/OpenAPIScripMaster.json
 */

import { logger } from '@/utils/logger';

export interface ScripMasterEntry {
  token: string;
  symbol: string;
  name: string;
  expiry: string;
  strike: string;
  lotsize: string;
  instrumenttype: string;
  exch_seg: string;
  tick_size: string;
}

export interface ScripMasterCache {
  data: ScripMasterEntry[];
  lastFetched: number;
  expiresAt: number;
}

// Use Next.js internal API route to avoid conflicts with backend /api/* routes
const SCRIP_MASTER_URL = "/internal-api/scrip-master";
const CACHE_DURATION = 3 * 24 * 60 * 60 * 1000; // 3 days (72 hours)
const CACHE_KEY = "angelone_scrip_master_cache";

class ScripMasterService {
  private cache: ScripMasterCache | null = null;

  /**
   * Fetch scrip master data via Next.js internal route.
   * Note: the route is backed by a local on-disk JSON file (no external fetch at runtime).
   */
  async fetchScripMaster(): Promise<ScripMasterEntry[]> {
    try {
      logger.debug("🌐 Loading scrip master via internal route...");
      const response = await fetch(SCRIP_MASTER_URL);
      
      if (!response.ok) {
        throw new Error(`Failed to fetch scrip master: ${response.statusText}`);
      }
      
      const result = await response.json();
      
      if (!result.success) {
        throw new Error(result.error || "Failed to fetch scrip master");
      }
      
      const data: ScripMasterEntry[] = result.data;
      
      // Validate data structure
      if (!Array.isArray(data)) {
        logger.error("❌ Invalid data format: expected array, got", typeof data);
        throw new Error("Invalid scrip master data format");
      }

      if (data.length === 0) {
        logger.warn("⚠️ Fetched empty scrip master data");
      }

      // Validate that entries have required fields
      const validEntries = data.filter(entry => 
        entry && 
        typeof entry.symbol === 'string' && 
        typeof entry.token === 'string' &&
        typeof entry.exch_seg === 'string'
      );

      if (validEntries.length !== data.length) {
        logger.warn(`⚠️ Filtered out ${data.length - validEntries.length} invalid entries`);
      }

      logger.debug(`✅ Fetched ${validEntries.length.toLocaleString()} valid scrips${result.cached ? ' (from server cache)' : ' (fresh)'}`);

      return validEntries;
    } catch (error) {
      logger.error("❌ Error fetching scrip master:", error);
      throw error;
    }
  }

  /**
   * Get scrip master data (with caching)
   */
  async getScripMaster(): Promise<ScripMasterEntry[]> {
    // Check memory cache first
    if (this.cache && Date.now() < this.cache.expiresAt) {
      const hoursRemaining = ((this.cache.expiresAt - Date.now()) / (1000 * 60 * 60)).toFixed(1);
      logger.debug(`💾 Using memory cache (${this.cache.data.length.toLocaleString()} scrips, expires in ${hoursRemaining}h)`);
      return this.cache.data;
    }

    // Check localStorage cache
    try {
      const cached = localStorage.getItem(CACHE_KEY);
      if (cached) {
        const parsed: ScripMasterCache = JSON.parse(cached);
        if (Date.now() < parsed.expiresAt) {
          const hoursRemaining = ((parsed.expiresAt - Date.now()) / (1000 * 60 * 60)).toFixed(1);
          const daysSinceLastFetch = ((Date.now() - parsed.lastFetched) / (1000 * 60 * 60 * 24)).toFixed(1);
          logger.debug(`💾 Using localStorage cache (${parsed.data.length.toLocaleString()} scrips, fetched ${daysSinceLastFetch}d ago, expires in ${hoursRemaining}h)`);
          this.cache = parsed;
          return parsed.data;
        } else {
          const daysSinceExpiry = ((Date.now() - parsed.expiresAt) / (1000 * 60 * 60 * 24)).toFixed(1);
          logger.debug(`⏰ Cache expired ${daysSinceExpiry}d ago, fetching fresh data...`);
        }
      }
    } catch (error) {
      logger.warn("⚠️ Error reading cache from localStorage:", error);
    }

    // Fetch fresh data (only when cache is expired or missing)
    logger.debug("🌐 Cache miss or expired - fetching scrip master from API...");
    const data = await this.fetchScripMaster();
    const cache: ScripMasterCache = {
      data,
      lastFetched: Date.now(),
      expiresAt: Date.now() + CACHE_DURATION,
    };

    // Update caches
    this.cache = cache;
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify(cache));
      logger.debug(`💾 Cached ${data.length.toLocaleString()} scrips to localStorage (expires in 3 days)`);
    } catch (error) {
      logger.warn("⚠️ Error saving cache to localStorage:", error);
    }
    
    return data;
  }

  /**
   * Get popular stocks (for initial display)
   * Fetches data if cache is not available to ensure stocks are shown
   */
  async getPopularStocks(options?: {
    exchange?: string;
    instrumentType?: string | string[]; // Support single or multiple types
    limit?: number;
  }): Promise<ScripMasterEntry[]> {
    // Try to get from cache first
    let allScrips: ScripMasterEntry[] = [];
    let needsFetch = false;
    
    // Check memory cache first
    if (this.cache && Date.now() < this.cache.expiresAt) {
      allScrips = this.cache.data;
      logger.debug(`💾 Using memory cache for popular stocks (${allScrips.length.toLocaleString()} scrips)`);
    } else {
      // Check localStorage cache
      try {
        const cached = localStorage.getItem(CACHE_KEY);
        if (cached) {
          const parsed: ScripMasterCache = JSON.parse(cached);
          if (Date.now() < parsed.expiresAt) {
            allScrips = parsed.data;
            this.cache = parsed; // Update memory cache
            logger.debug(`💾 Using localStorage cache for popular stocks (${allScrips.length.toLocaleString()} scrips)`);
          } else {
            logger.debug("⏰ Cache expired - will fetch fresh data");
            needsFetch = true;
          }
        } else {
          logger.debug("📭 No cache available - will fetch fresh data");
          needsFetch = true;
        }
      } catch (error) {
        logger.warn("⚠️ Error reading cache:", error);
        needsFetch = true;
      }
    }

    // If no cache available, fetch data to ensure stocks are shown
    if (needsFetch || allScrips.length === 0) {
      logger.debug("🌐 Fetching scrip master for popular stocks...");
      try {
        allScrips = await this.getScripMaster();
      } catch (error) {
        logger.error("❌ Failed to fetch scrip master:", error);
        // Return empty array if fetch fails
        return [];
      }
    }
    
    // Determine if we're looking for F&O contracts
    const isFutures = options?.instrumentType && (
      (Array.isArray(options.instrumentType) && options.instrumentType.some(t => t === "FUTSTK" || t === "FUTIDX")) ||
      (!Array.isArray(options.instrumentType) && (options.instrumentType === "FUTSTK" || options.instrumentType === "FUTIDX"))
    );
    const isOptions = options?.instrumentType && (
      (Array.isArray(options.instrumentType) && options.instrumentType.some(t => t === "OPTSTK" || t === "OPTIDX")) ||
      (!Array.isArray(options.instrumentType) && (options.instrumentType === "OPTSTK" || options.instrumentType === "OPTIDX"))
    );

    // Popular equity symbols (for Equity market type - exact match)
    const popularEquitySymbols = [
      "RELIANCE", "TCS", "HDFCBANK", "INFY", "ICICIBANK", 
      "HINDUNILVR", "ITC", "SBIN", "BHARTIARTL", "KOTAKBANK",
      "LT", "AXISBANK", "ASIANPAINT", "MARUTI", "SUNPHARMA",
      "TITAN", "ULTRACEMCO", "BAJFINANCE", "NESTLEIND", "WIPRO"
    ];

    // Popular base symbols for F&O (these will match contracts like NIFTY24JANFUT, NIFTY24JAN22000CE, etc.)
    const popularFOSymbols = ["NIFTY", "BANKNIFTY", "FINNIFTY", "RELIANCE", "TCS", "HDFCBANK", "INFY", "ICICIBANK"];

    // Filter scrips based on options
    let filtered: ScripMasterEntry[] = [];

    if (isFutures || isOptions) {
      // For F&O, filter by base symbol (e.g., "NIFTY" matches "NIFTY24JANFUT", "NIFTY24JAN22000CE", etc.)
      filtered = allScrips.filter((scrip) => {
        // Filter by exchange
        if (options?.exchange && scrip.exch_seg !== options.exchange) {
          return false;
        }

        // Filter by instrument type
        if (options?.instrumentType) {
          const instrumentTypes = Array.isArray(options.instrumentType) 
            ? options.instrumentType 
            : [options.instrumentType];
          if (!instrumentTypes.includes(scrip.instrumenttype)) {
            return false;
          }
        }

        // For F&O, check if symbol starts with any popular base symbol
        const symbolUpper = scrip.symbol.toUpperCase();
        return popularFOSymbols.some(baseSymbol => symbolUpper.startsWith(baseSymbol));
      });

      // Sort F&O contracts: prioritize nearest expiry, then by strike (for options)
      filtered.sort((a, b) => {
        // Sort by expiry (nearest first)
        if (a.expiry && b.expiry) {
          const expiryA = parseInt(a.expiry);
          const expiryB = parseInt(b.expiry);
          if (expiryA !== expiryB) {
            return expiryA - expiryB;
          }
        }
        // For options, sort by strike (ATM first)
        if (isOptions && a.strike && b.strike) {
          const strikeA = parseFloat(a.strike);
          const strikeB = parseFloat(b.strike);
          return strikeA - strikeB;
        }
        return 0;
      });

      logger.debug(`✨ F&O contracts found: ${filtered.length}`);
    } else {
      // For Equity, use the original logic (exact match)
      filtered = allScrips.filter((scrip) => {
        // Filter by exchange
        if (options?.exchange && scrip.exch_seg !== options.exchange) {
          return false;
        }

        // Filter by instrument type
        if (options?.instrumentType) {
          const instrumentTypes = Array.isArray(options.instrumentType) 
            ? options.instrumentType 
            : [options.instrumentType];
          if (!instrumentTypes.includes(scrip.instrumenttype)) {
            return false;
          }
        }

        // Check if it's a popular equity stock (exact match)
        return popularEquitySymbols.includes(scrip.symbol);
      });

      logger.debug(`✨ Popular equity stocks found: ${filtered.length}`);
    }

    return filtered.slice(0, options?.limit || 20);
  }

  /**
   * Search scrips by symbol or name
   * This will fetch scrip master if not cached (lazy loading)
   */
  async searchScrips(query: string, options?: {
    exchange?: string;
    instrumentType?: string | string[]; // Support single or multiple types
    limit?: number;
  }): Promise<ScripMasterEntry[]> {
    // Only fetch if cache doesn't exist - lazy loading
    const allScrips = await this.getScripMaster();
    const lowerQuery = query.toLowerCase().trim();

    logger.debug(`🔍 searchScrips called with:`, {
      query,
      exchange: options?.exchange,
      instrumentType: options?.instrumentType,
      limit: options?.limit,
      totalScrips: allScrips.length
    });

    // If no query, return popular stocks
    if (!lowerQuery) {
      logger.debug("📭 Empty query, returning popular stocks");
      return this.getPopularStocks(options);
    }

    // Helper function to extract base symbol from F&O contracts
    const extractBaseSymbol = (symbol: string): string => {
      // F&O symbols have formats like:
      // - "NIFTY24JANFUT" -> "NIFTY"
      // - "NIFTY24JAN22000CE" -> "NIFTY"
      // - "RELIANCE24JANFUT" -> "RELIANCE"
      // - "BANKNIFTY24JAN22000CE" -> "BANKNIFTY"
      
      // Try to find where the date/expiry starts (usually 2 digits + 3 letters)
      // Pattern: [A-Z]+ followed by [0-9]{2}[A-Z]{3}
      const datePattern = /^([A-Z]+)(\d{2}[A-Z]{3})/;
      const match = symbol.match(datePattern);
      if (match) {
        return match[1].toLowerCase();
      }
      
      // Fallback: extract all leading letters
      const letterMatch = symbol.match(/^([A-Z]+)/);
      return letterMatch ? letterMatch[1].toLowerCase() : symbol.toLowerCase();
    };

    // Helper function to extract strike price from options
    const extractStrike = (scrip: ScripMasterEntry): string | null => {
      if (scrip.strike) {
        return scrip.strike.toLowerCase();
      }
      // Try to extract from symbol for options (e.g., "NIFTY24JAN22000CE")
      if (scrip.instrumenttype === "OPTSTK" || scrip.instrumenttype === "OPTIDX") {
        // Pattern: symbol + expiry + strike + CE/PE
        // e.g., "NIFTY24JAN22000CE" -> extract "22000"
        const strikeMatch = scrip.symbol.match(/\d{2}[A-Z]{3}(\d+)(CE|PE)$/);
        if (strikeMatch) {
          return strikeMatch[1];
        }
      }
      return null;
    };

    // Check if query is numeric (could be strike price)
    const isNumericQuery = /^\d+$/.test(lowerQuery);
    const queryAsNumber = isNumericQuery ? parseInt(lowerQuery, 10) : null;
    
    // Check if query contains numbers (e.g., "reliance1500")
    const queryHasNumbers = /\d/.test(lowerQuery);
    const queryNumbers = queryHasNumbers ? lowerQuery.match(/\d+/g) : null;

    // First, find all scrips matching the query text with improved F&O support
    const textMatches = allScrips.filter((scrip) => {
      const symbolLower = scrip.symbol.toLowerCase();
      const nameLower = scrip.name.toLowerCase();
      
      // Basic matches - include all potential matches, scoring will prioritize
      const matchesSymbol = symbolLower.includes(lowerQuery);
      const matchesName = nameLower.includes(lowerQuery);
      
      // Check if it's F&O contract
      const isFuturesOrOptions = scrip.instrumenttype === "FUTSTK" || scrip.instrumenttype === "FUTIDX" ||
                                 scrip.instrumenttype === "OPTSTK" || scrip.instrumenttype === "OPTIDX";
      
      if (isFuturesOrOptions) {
        // Extract base symbol for better matching
        const baseSymbol = extractBaseSymbol(scrip.symbol);
        
        // Match base symbol (e.g., "NIFTY" matches "NIFTY24JANFUT")
        const matchesBaseSymbol = baseSymbol.includes(lowerQuery) || 
                                  lowerQuery.includes(baseSymbol) ||
                                  baseSymbol.startsWith(lowerQuery) ||
                                  lowerQuery.startsWith(baseSymbol);
        
        // Match strike price if query is numeric
        let matchesStrike = false;
        if (isNumericQuery && queryAsNumber !== null) {
          const strike = extractStrike(scrip);
          if (strike) {
            const strikeNum = parseInt(strike, 10);
            // Match exact strike or close strikes (within 1000)
            matchesStrike = strikeNum === queryAsNumber || 
                          Math.abs(strikeNum - queryAsNumber) < 1000 ||
                          strike.includes(lowerQuery);
          }
        }
        
        // Match expiry date (e.g., "24JAN" or "JAN")
        const matchesExpiry = scrip.expiry && 
                             scrip.expiry.toLowerCase().includes(lowerQuery);
        
        // Match option type (CE/PE)
        const matchesOptionType = lowerQuery === "ce" || lowerQuery === "pe" ||
                                 lowerQuery === "call" || lowerQuery === "put";
        
        return matchesSymbol || matchesName || matchesBaseSymbol || matchesStrike || 
               matchesExpiry || matchesOptionType;
      }
      
      // For equity, just check symbol and name
      return matchesSymbol || matchesName;
    });

    logger.debug(`📝 Text matches (symbol or name contains "${query}"): ${textMatches.length}`);

    // Apply filters
    let filtered = textMatches.filter((scrip) => {
      if (options?.exchange && scrip.exch_seg !== options.exchange) {
        return false;
      }
      if (options?.instrumentType) {
        // Support both single string and array of strings
        const instrumentTypes = Array.isArray(options.instrumentType) 
          ? options.instrumentType 
          : [options.instrumentType];
        if (!instrumentTypes.includes(scrip.instrumenttype)) {
          return false;
        }
      }
      return true;
    });

    logger.debug(`🎯 After applying filters: ${filtered.length} scrips`);
    
    if (filtered.length > 0) {
      logger.debug(`📋 Sample filtered results:`, filtered.slice(0, 3).map(s => ({
        symbol: s.symbol,
        name: s.name,
        exchange: s.exch_seg,
        type: s.instrumenttype
      })));
    }

    // If no results with filters, try without instrument type filter
    if (filtered.length === 0 && options?.instrumentType) {
      logger.debug(`⚠️ No results with instrumentType="${options.instrumentType}", trying without it...`);
      filtered = textMatches.filter((scrip) => {
        if (options?.exchange && scrip.exch_seg !== options.exchange) {
          return false;
        }
        return true;
      });
      logger.debug(`🔄 Without instrument type filter: ${filtered.length} scrips`);
    }

    // If still no results, return all text matches (no filters)
    if (filtered.length === 0) {
      logger.debug(`⚠️ No results with any filters, returning all text matches`);
      filtered = textMatches;
      logger.debug(`🔄 Without filters: ${filtered.length} scrips`);
      if (filtered.length > 0) {
        logger.debug(`📋 Sample unfiltered results:`, filtered.slice(0, 3).map(s => ({
          symbol: s.symbol,
          name: s.name,
          exchange: s.exch_seg,
          type: s.instrumenttype
        })));
      }
    }

    // Calculate relevance score for better sorting
    // Prioritizes exact matches and matches that start with the query
    const calculateRelevanceScore = (scrip: ScripMasterEntry): number => {
      let score = 0;
      const symbolLower = scrip.symbol.toLowerCase();
      const nameLower = scrip.name.toLowerCase();
      const isFuturesOrOptions = scrip.instrumenttype === "FUTSTK" || scrip.instrumenttype === "FUTIDX" ||
                                 scrip.instrumenttype === "OPTSTK" || scrip.instrumenttype === "OPTIDX";
      
      // Exact symbol match (highest priority) - e.g., "reliance1500" === "reliance1500"
      if (symbolLower === lowerQuery) {
        score += 10000;
      }
      // Symbol starts with query - e.g., "reliance1500" matches "reliance1500ce" or "reliance1500fut"
      else if (symbolLower.startsWith(lowerQuery)) {
        score += 5000;
      }
      // Symbol contains query as whole word or significant part - e.g., "reliance1500" in "reliance1500jan"
      else if (symbolLower.includes(lowerQuery)) {
        // Check if it's a meaningful match (not just partial substring)
        const queryIndex = symbolLower.indexOf(lowerQuery);
        const isWordBoundary = queryIndex === 0 || 
                              !/[a-z0-9]/.test(symbolLower[queryIndex - 1]);
        if (isWordBoundary) {
          score += 2000; // Higher score for word boundary matches
        } else {
          score += 500; // Lower score for substring matches (e.g., "reliance1500" in "reliance1320")
        }
      }
      
      // For F&O, check base symbol match
      if (isFuturesOrOptions) {
        const baseSymbol = extractBaseSymbol(scrip.symbol);
        // Exact base symbol match
        if (baseSymbol === lowerQuery) {
          score += 3000;
        }
        // Base symbol starts with query
        else if (baseSymbol.startsWith(lowerQuery)) {
          score += 2000;
        }
        // Base symbol contains query (but lower priority)
        else if (baseSymbol.includes(lowerQuery)) {
          score += 800;
        }
        
        // Strike price match (if query is numeric)
        if (isNumericQuery && queryAsNumber !== null) {
          const strike = extractStrike(scrip);
          if (strike) {
            const strikeNum = parseInt(strike, 10);
            if (strikeNum === queryAsNumber) {
              score += 2500; // Exact strike match
            } else if (Math.abs(strikeNum - queryAsNumber) < 100) {
              score += 1000; // Close strike
            } else if (Math.abs(strikeNum - queryAsNumber) < 1000) {
              score += 300; // Far strike
            }
          }
        }
      }
      
      // If query contains numbers, prioritize symbols that contain those exact numbers
      // e.g., "reliance1500" should prioritize "reliance1500" over "reliance1320"
      if (queryHasNumbers && queryNumbers) {
        const symbolNumbers = symbolLower.match(/\d+/g);
        if (symbolNumbers) {
          // Check if symbol contains all the numbers from query in the same order
          let numbersMatchIndex = 0;
          let allNumbersFound = true;
          for (const queryNum of queryNumbers) {
            const found = symbolNumbers.find((symNum, idx) => 
              idx >= numbersMatchIndex && symNum.includes(queryNum)
            );
            if (found) {
              numbersMatchIndex = symbolNumbers.indexOf(found) + 1;
            } else {
              allNumbersFound = false;
              break;
            }
          }
          
          if (allNumbersFound) {
            // Check if numbers appear in the same position/context
            const queryNumStr = queryNumbers.join('');
            const symbolNumStr = symbolNumbers.join('');
            if (symbolNumStr.includes(queryNumStr)) {
              score += 3000; // Exact number sequence match
            } else {
              score += 1000; // All numbers present but different order
            }
          }
        }
      }
      
      // Check if symbol contains query as prefix of a number (e.g., "reliance1500" in "reliance1500ce")
      // This helps prioritize "reliance1500" over "reliance1320" when searching "reliance1500"
      if (symbolLower.includes(lowerQuery)) {
        const queryIndex = symbolLower.indexOf(lowerQuery);
        // If query appears at the start or after a non-alphanumeric character, boost score
        if (queryIndex === 0 || !/[a-z0-9]/.test(symbolLower[queryIndex - 1])) {
          // Additional boost if the match is more specific
          const remainingAfterMatch = symbolLower.substring(queryIndex + lowerQuery.length);
          // If nothing follows or only valid suffixes (CE, PE, FUT, etc.), it's a better match
          if (remainingAfterMatch.length === 0 || 
              /^(ce|pe|fut|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|\d+)/i.test(remainingAfterMatch)) {
            score += 2000;
          }
        }
      }
      
      // Name match (lower priority)
      if (nameLower.includes(lowerQuery)) {
        if (nameLower.startsWith(lowerQuery)) {
          score += 300;
        } else {
          score += 100;
        }
      }
      
      // Prefer equity over F&O if query doesn't seem F&O specific
      if (!isFuturesOrOptions && !isNumericQuery) {
        score += 50;
      }
      
      return score;
    };

    // Sort by relevance score (highest first)
    filtered.sort((a, b) => {
      const scoreA = calculateRelevanceScore(a);
      const scoreB = calculateRelevanceScore(b);
      
      if (scoreA !== scoreB) {
        return scoreB - scoreA; // Higher score first
      }
      
      // If scores are equal, sort alphabetically
      return a.symbol.localeCompare(b.symbol);
    });

    const finalResults = filtered.slice(0, options?.limit || 50);
    logger.debug(`✅ Returning ${finalResults.length} results (limit: ${options?.limit || 50})`);

    return finalResults;
  }

  /**
   * Get token for a symbol
   */
  async getTokenForSymbol(symbol: string, exchange?: string): Promise<string | null> {
    const allScrips = await this.getScripMaster();
    const upperSymbol = symbol.toUpperCase();
    
    const scrip = allScrips.find((s) => {
      const matches = s.symbol.toUpperCase() === upperSymbol || s.name.toUpperCase() === upperSymbol;
      if (!matches) return false;
      if (exchange && s.exch_seg !== exchange) return false;
      return true;
    });

    return scrip?.token || null;
  }

  /**
   * Get scrip details by token
   */
  async getScripByToken(token: string): Promise<ScripMasterEntry | null> {
    const allScrips = await this.getScripMaster();
    const scrip = allScrips.find((s) => s.token === token);
    if (scrip) {
      logger.debug(`🔍 Found scrip by token ${token}:`, { symbol: scrip.symbol, name: scrip.name });
    }
    return scrip || null;
  }

  /**
   * Clear cache
   */
  clearCache(): void {
    this.cache = null;
    try {
      localStorage.removeItem(CACHE_KEY);
    } catch (error) {
      logger.warn("Error clearing cache:", error);
    }
  }
}

// Singleton instance
export const scripMasterService = new ScripMasterService();
export default scripMasterService;

