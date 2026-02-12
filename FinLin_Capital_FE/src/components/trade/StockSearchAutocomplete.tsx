"use client";

import { useState, useRef, useEffect } from "react";
import { Input } from "@headlessui/react";
import clsx from "clsx";
import { useScripSearch } from "@/hooks/useScripSearch";
import { useMarketData } from "@/hooks/useWebSocket";
import { useWebSocketContext } from "@/contexts/WebSocketContext";
import { cleanToken } from "@/services/WebSocketService";
import type { ScripMasterEntry } from "@/services/scripMasterService";
import { formatRupees } from "@/utils/numberFormat";
import {
  formatContractName,
  formatExpiryDate,
  isFutures,
  isOptions,
  getOptionType,
} from "@/utils/futuresOptionsUtils";

export interface StockSearchAutocompleteProps {
  value: string;
  onChange: (symbol: string, scrip: ScripMasterEntry | null) => void;
  onPriceUpdate?: (price: number) => void;
  exchange?: string;
  instrumentType?: string | string[]; // Support both single and array
  placeholder?: string;
  className?: string;
  disableLiveUpdates?: boolean;
  isWebSocketConnecting?: boolean; // New prop to show loading state
}

export default function StockSearchAutocomplete({
  value,
  onChange,
  onPriceUpdate,
  exchange,
  instrumentType,
  placeholder = "Search symbol (e.g. RELIANCE)",
  className,
  disableLiveUpdates = false,
  isWebSocketConnecting = false,
}: StockSearchAutocompleteProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [selectedScrip, setSelectedScrip] = useState<ScripMasterEntry | null>(null);
  const [inputValue, setInputValue] = useState(value || "");
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const isUserTyping = useRef(false);

  // Use WebSocket connection from context (managed by parent page)
  // Fallback: if context not available and live updates enabled, show connecting state
  let isConnected = false;
  try {
    const context = useWebSocketContext();
    isConnected = context.isConnected;
  } catch {
    // Context not available - component is used outside WebSocketProvider
    // In this case, disable live updates
    if (!disableLiveUpdates) {
      console.warn("⚠️ StockSearchAutocomplete: WebSocketContext not available. Live updates disabled.");
    }
  }

  // Search for scrips using the input value
  const { query, setQuery, results, isLoading, totalAvailable } = useScripSearch({
    exchange,
    instrumentType,
    limit: 20,
    showInitialResults: true,
  });

  // Log filter parameters
  useEffect(() => {
    console.log("🔧 StockSearchAutocomplete filters:", {
      exchange,
      instrumentType,
      hasExchange: !!exchange,
      hasInstrumentType: !!instrumentType,
    });
  }, [exchange, instrumentType]);

  // Log search results
  useEffect(() => {
    if (!isLoading && results.length > 0) {
      console.log(`📋 Search results for "${query || "initial load"}":`, {
        count: results.length,
        totalAvailable,
        samples: results.slice(0, 3).map((r) => ({ symbol: r.symbol, name: r.name, token: r.token })),
      });
    } else if (!isLoading && results.length === 0 && query) {
      console.log(`⚠️ No results found for "${query}"`);
    }
  }, [results, isLoading, query, totalAvailable]);

  // Clean token before subscribing to ensure consistent matching
  const cleanedToken = selectedScrip?.token ? cleanToken(selectedScrip.token) : undefined;
  
  // Subscribe to live price for selected scrip
  const { data: marketData } = useMarketData({
    token: cleanedToken,
    exchange: selectedScrip?.exch_seg || "NSE",
    mode: 3,
    enabled: !disableLiveUpdates && isConnected && !!cleanedToken,
  });

  // Log market data updates and ensure component reacts to changes
  useEffect(() => {
    if (marketData) {
      console.log("💰 Live Market Data Update in StockSearchAutocomplete:", {
        symbol: marketData.symbol,
        token: marketData.token,
        price: marketData.currentPrice,
        change: marketData.changePercent,
        volume: marketData.volume,
        high: marketData.highPrice,
        low: marketData.lowPrice,
        timestamp: new Date().toLocaleTimeString(),
        selectedScripToken: selectedScrip?.token,
        selectedScripSymbol: selectedScrip?.symbol,
        tokensMatch: cleanToken(marketData.token) === cleanToken(selectedScrip?.token || ""),
      });
    } else {
      console.log("⚠️ StockSearchAutocomplete: marketData is null", {
        selectedScripToken: selectedScrip?.token,
        selectedScripSymbol: selectedScrip?.symbol,
        isConnected,
        cleanedToken,
      });
    }
  }, [marketData, selectedScrip, isConnected, cleanedToken]);

  // Update price when market data arrives
  useEffect(() => {
    if (marketData && onPriceUpdate && marketData.currentPrice > 0) {
      onPriceUpdate(marketData.currentPrice);
    }
  }, [marketData, onPriceUpdate]);

  // Track if we have a valid selection to prevent parent from overriding
  const hasValidSelection = useRef(false);

  // Only update input value from prop when not typing AND we don't have a valid selection
  useEffect(() => {
    if (!isUserTyping.current && !hasValidSelection.current && value !== inputValue) {
      console.log("📝 Syncing input from parent prop:", {
        fromValue: value,
        currentInputValue: inputValue,
      });
      setInputValue(value);
      setQuery(value);
    }
  }, [value, inputValue, setQuery]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
        isUserTyping.current = false;
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  const handleSelect = (scrip: ScripMasterEntry) => {
    console.log("🎯 User selected stock:", {
      symbol: scrip.symbol,
      name: scrip.name,
      token: scrip.token,
      exchange: scrip.exch_seg,
      instrumentType: scrip.instrumenttype,
    });

    // Mark that we have a valid selection
    hasValidSelection.current = true;
    
    setSelectedScrip(scrip);
    setInputValue(scrip.symbol);
    setQuery(scrip.symbol);
    setIsOpen(false);
    
    // Notify parent of selection
    onChange(scrip.symbol, scrip);

    setTimeout(() => {
      isUserTyping.current = false;
      console.log("✅ Selection complete. Input shows:", scrip.symbol);
    }, 0);
  };

  const handleInputChange = (newValue: string) => {
    console.log("✏️ User typing:", newValue);
    isUserTyping.current = true;
    hasValidSelection.current = false; // Clear selection when user types
    setInputValue(newValue);
    setQuery(newValue);
    setIsOpen(true);
    setSelectedScrip(null);
    onChange(newValue, null);
  };

  const handleFocus = () => {
    console.log("👆 Input focused");
    // Clear input when focused/clicked
    if (inputValue) {
      console.log("🧹 Clearing input on focus");
      hasValidSelection.current = false;
      setInputValue("");
      setQuery("");
      setSelectedScrip(null);
      onChange("", null);
    }
    setIsOpen(true);
  };

  const handleBlur = () => {
    setTimeout(() => {
      isUserTyping.current = false;
    }, 200);
  };

  return (
    <div ref={containerRef} className="relative">
      <Input
        ref={inputRef}
        value={inputValue}
        onChange={(e) => handleInputChange(e.target.value)}
        onFocus={handleFocus}
        onBlur={handleBlur}
        placeholder={placeholder}
        disabled={isWebSocketConnecting} // Disable while WebSocket is connecting
        className={clsx(
          "w-full rounded-xl border border-white/10 bg-white px-4 py-3 text-sm text-black placeholder:text-slate-500",
          "focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300",
          isWebSocketConnecting && "cursor-not-allowed opacity-60",
          className,
        )}
      />

      {/* WebSocket connecting indicator */}
      {isWebSocketConnecting && (
        <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-2">
          <div className="h-4 w-4 animate-spin rounded-full border-2 border-emerald-500 border-t-transparent"></div>
          <span className="text-xs font-medium text-slate-500">
            Connecting...
          </span>
        </div>
      )}

      {/* Live price indicator */}
      {!disableLiveUpdates && selectedScrip && marketData && marketData.currentPrice > 0 && (
        <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
          <span 
            key={`price-${marketData.currentPrice}-${marketData.token}`}
            className="text-xs font-semibold text-emerald-600 transition-all duration-200"
          >
            {formatRupees(marketData.currentPrice)}
          </span>
          {marketData.changePercent !== undefined && (
            <span className={clsx(
              "text-xs font-semibold",
              marketData.changePercent >= 0 ? "text-emerald-500" : "text-red-500"
            )}>
              {marketData.changePercent >= 0 ? "+" : ""}{marketData.changePercent.toFixed(2)}%
            </span>
          )}
        </div>
      )}

      {/* Dropdown */}
      {isOpen && (
        <div className="absolute left-0 right-0 top-full mt-2 z-50 max-h-96 overflow-y-auto rounded-2xl border border-neutral-200 bg-white text-sm text-black shadow-xl">
          {isLoading ? (
            <div className="px-4 py-3 text-sm text-slate-500">
              <div className="flex items-center gap-2">
                <div className="h-4 w-4 animate-spin rounded-full border-2 border-emerald-500 border-t-transparent"></div>
                <span>{query ? "Searching..." : "Loading stocks..."}</span>
              </div>
            </div>
          ) : results.length === 0 ? (
            <div className="px-4 py-3 text-sm text-slate-500">
              {query ? (
                <div>
                  <p>No stocks found for &quot;{query}&quot;. Try a different search term.</p>
                  <p className="mt-1 text-xs text-slate-400">Make sure you&apos;re searching in the correct market type (Equity/Futures/Options).</p>
                </div>
              ) : (
                <div>
                  <p>Loading stocks...</p>
                  <p className="mt-1 text-xs text-slate-400">If this persists, try searching for a specific symbol.</p>
                </div>
              )}
            </div>
          ) : (
            <>
              {!query && totalAvailable > 0 && (
                <div className="sticky top-0 border-b border-emerald-100 bg-emerald-50 px-4 py-2">
                  <p className="text-xs font-semibold text-emerald-700">
                    💡 Total Stocks ({totalAvailable.toLocaleString()} total available)
                  </p>
                </div>
              )}
              {query && (
                <div className="sticky top-0 border-b border-blue-100 bg-blue-50 px-4 py-2">
                  <p className="text-xs font-semibold text-blue-700">
                    🔍 Search Results ({results.length} found)
                  </p>
                </div>
              )}
              {results.map((scrip) => (
                <button
                  key={`${scrip.token}-${scrip.symbol}`}
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => handleSelect(scrip)}
                  className={clsx(
                    "flex w-full items-center justify-between border-b border-slate-100 px-4 py-3 text-left transition-colors hover:bg-emerald-50 last:border-b-0",
                    "focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300",
                    selectedScrip?.token === scrip.token && "bg-emerald-50",
                  )}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-semibold text-black">
                        {isFutures(scrip.instrumenttype) || isOptions(scrip.instrumenttype)
                          ? formatContractName(scrip)
                          : scrip.symbol}
                      </span>
                      <span className="rounded bg-slate-100 px-1.5 py-0.5 text-xs uppercase text-slate-400">
                        {scrip.exch_seg}
                      </span>
                      {isFutures(scrip.instrumenttype) && (
                        <span className="rounded bg-purple-100 px-1.5 py-0.5 text-xs font-semibold text-purple-700">
                          FUTURES
                        </span>
                      )}
                      {isOptions(scrip.instrumenttype) && (
                        <span
                          className={clsx(
                            "rounded px-1.5 py-0.5 text-xs font-semibold",
                            getOptionType(scrip.symbol) === "CE"
                              ? "bg-green-100 text-green-700"
                              : "bg-red-100 text-red-700"
                          )}
                        >
                          {getOptionType(scrip.symbol) || "OPT"}
                        </span>
                      )}
                      {scrip.lotsize && parseInt(scrip.lotsize, 10) > 1 && (
                        <span className="rounded bg-blue-100 px-1.5 py-0.5 text-xs font-semibold text-blue-700">
                          Lot: {scrip.lotsize}
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 truncate text-xs text-slate-500">
                      {scrip.name || formatContractName(scrip)}
                    </p>
                    {scrip.expiry && (
                      <div className="mt-1 flex items-center gap-2 text-xs">
                        <span className="text-orange-600">📅 {formatExpiryDate(scrip.expiry)}</span>
                        {isOptions(scrip.instrumenttype) && scrip.strike && (
                          <span className="text-blue-600">⚡ Strike: ₹{(parseFloat(scrip.strike) / 100).toLocaleString()}</span>
                        )}
                      </div>
                    )}
                  </div>
                  <div className="ml-4 flex-shrink-0 text-right">
                    <p className="text-xs text-slate-400">Token</p>
                    <p className="font-mono text-xs font-semibold text-slate-600">{scrip.token}</p>
                  </div>
                </button>
              ))}
            </>
          )}
        </div>
      )}
    </div>
  );
}
