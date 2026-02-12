import { useState, useEffect, useCallback } from "react";
import { useDebounce } from "./useDebounce";
import scripMasterService, { type ScripMasterEntry } from "@/services/scripMasterService";

export interface UseScripSearchOptions {
  exchange?: string;
  instrumentType?: string | string[]; // Support single or multiple instrument types
  limit?: number;
  debounceMs?: number;
  showInitialResults?: boolean;
}

export interface UseScripSearchReturn {
  query: string;
  setQuery: (query: string) => void;
  results: ScripMasterEntry[];
  isLoading: boolean;
  error: string | null;
  clearSearch: () => void;
  totalAvailable: number;
}

// Popular stocks to show when dropdown opens
const POPULAR_SYMBOLS = [
  "RELIANCE", "TCS", "HDFCBANK", "INFY", "ICICIBANK",
  "HINDUNILVR", "ITC", "SBIN", "BHARTIARTL", "KOTAKBANK",
  "LT", "AXISBANK", "ASIANPAINT", "MARUTI", "SUNPHARMA",
  "TITAN", "ULTRACEMCO", "NESTLEIND", "WIPRO", "BAJFINANCE"
];

/**
 * Hook for searching AngelOne scrip master data
 */
export function useScripSearch(options: UseScripSearchOptions = {}): UseScripSearchReturn {
  const { exchange, instrumentType, limit = 50, debounceMs = 300, showInitialResults = true } = options;
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<ScripMasterEntry[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [totalAvailable, setTotalAvailable] = useState(0);

  const debouncedQuery = useDebounce(query, debounceMs);

  useEffect(() => {
   
    setIsLoading(true);
    setError(null);

    // If no query and showInitialResults, load popular stocks
    if (!debouncedQuery.trim() && showInitialResults) {
      scripMasterService
        .getPopularStocks({ exchange, instrumentType, limit })
        .then((popularStocks) => {
          // Get total count from cache or fetched data
          const cached = localStorage.getItem("angelone_scrip_master_cache");
          if (cached) {
            try {
              const parsed = JSON.parse(cached);
              setTotalAvailable(parsed.data?.length || 0);
            } catch {
              // If we have results, estimate total from that
              setTotalAvailable(popularStocks.length > 0 ? popularStocks.length * 100 : 0);
            }
          } else {
            // Estimate based on results
            setTotalAvailable(popularStocks.length > 0 ? popularStocks.length * 100 : 0);
          }

          console.log(`💡 Loaded ${popularStocks.length} popular stocks`);
          if (popularStocks.length > 0) {
            console.log("📋 First 3 results:", popularStocks.slice(0, 3).map(s => ({ 
              symbol: s.symbol, 
              name: s.name,
              exchange: s.exch_seg,
              type: s.instrumenttype
            })));
          } else {
            console.warn("⚠️ No popular stocks found. This might indicate a data loading issue.");
          }
          
          setResults(popularStocks);
          setIsLoading(false);
        })
        .catch((err) => {
          console.error("❌ Error loading popular stocks:", err);
          setError(err.message || "Failed to load stocks. Please try searching for a specific symbol.");
          setResults([]);
          setIsLoading(false);
        });
    } else if (debouncedQuery.trim()) {
      // Search when user types
      console.log(`🔍 User searching for: "${debouncedQuery}"`);
      console.log(`   Filters: exchange=${exchange}, instrumentType=${instrumentType}, limit=${limit}`);
      
      scripMasterService
        .searchScrips(debouncedQuery, { exchange, instrumentType, limit })
        .then((data) => {
          console.log(`✅ Search completed: Found ${data.length} results for "${debouncedQuery}"`);
          if (data.length > 0) {
            console.log("📋 First 3 results:", data.slice(0, 3).map((s) => ({ 
              symbol: s.symbol, 
              name: s.name, 
              token: s.token,
              exchange: s.exch_seg,
              type: s.instrumenttype
            })));
          } else {
            console.log("⚠️ No results returned from searchScrips");
          }
          setResults(data);
          setIsLoading(false);
        })
        .catch((err) => {
          console.error("❌ Error searching scrips:", err);
          console.error("Error details:", err);
          setError(err.message || "Failed to search stocks");
          setResults([]);
          setIsLoading(false);
        });
    } else {
      console.log("📭 Empty query, clearing results");
      setResults([]);
      setIsLoading(false);
    }
  }, [debouncedQuery, exchange, instrumentType, limit, showInitialResults]);

  const clearSearch = useCallback(() => {
    setQuery("");
    setResults([]);
    setError(null);
  }, []);

  return {
    query,
    setQuery,
    results,
    isLoading,
    error,
    clearSearch,
    totalAvailable,
  };
}
