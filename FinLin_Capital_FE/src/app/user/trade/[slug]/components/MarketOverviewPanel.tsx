"use client";

import { useMemo, useState } from "react";

import CustomTabs from "@/components/Tabs/Tabs";
import TradingOverview from "@/components/trade/TradingOverview";
import MyHoldings, { type HoldingRow } from "@/components/trade/MyHoldings";
import MyLimits from "./MyLimits";
import LottieAnimation from "@/components/LottieAnimation/LottieAnimation";
import type { MarketLeadersInterface, MarketCategory } from "@/components/trade/MarketLeaders.data";
import type { TradeState } from "@/app/store/slices/user/tradeSlice";

import type { MarketInstrument } from "../types";

type MarketOverviewPanelProps = {
  marketType: TradeState["marketType"];
  instruments: MarketInstrument[];
  holdings: HoldingRow[];
  isMarketDataLoading: boolean;
  marketDataError: string | null;
  onMarketChange: (nextMarket: TradeState["marketType"]) => void;
  onLeaderBuy: (instrument: MarketLeadersInterface) => void;
  onHoldingSell: (holding: HoldingRow) => void;
};

const MARKET_DETAILS: Record<
  TradeState["marketType"],
  { narrative: string; highlights: Array<{ label: string; value: string }> }
> = {
  Equity: {
    narrative:
      "Heavy inflows continue into domestic equities as asset managers rotate into quality defensives. Keep an eye on high beta names delivering outperforming alpha with controlled volatility.",
    highlights: [
      { label: "Advances", value: "18 of 24" },
      { label: "Sector Lead", value: "Banking & Financials" },
      { label: "Volatility", value: "INDIA VIX 12.8 (-0.4%)" },
      { label: "Value Traded", value: "₹1.2 Trillion" },
    ],
  },
  Futures: {
    narrative:
      "Index futures are pricing in a constructive weekly close with moderate contango. Traders are building long gamma structures into expiry while defending key supports.",
    highlights: [
      { label: "Open Interest", value: "▲ 6.2%" },
      { label: "Basis", value: "+42 pts vs spot" },
      { label: "Lot Participation", value: "112K lots traded" },
      { label: "Top Theme", value: "Private banks rotation" },
    ],
  },
  Options: {
    narrative:
      "Volatility sellers remain active as front-end IV cools off. Deep ITM call spreads with protective puts are in focus while traders monetize weekly premium decay.",
    highlights: [
      { label: "IV Rank", value: "38%" },
      { label: "Max Pain", value: "23,000" },
      { label: "Put/Call OI", value: "0.84" },
      { label: "Hot Strategy", value: "Calendar call spreads" },
    ],
  },
};

const MARKET_TYPES: TradeState["marketType"][] = ["Equity", "Futures", "Options"];

const MarketOverviewPanel = ({
  marketType,
  instruments,
  holdings,
  isMarketDataLoading,
  marketDataError,
  onMarketChange,
  onLeaderBuy,
  onHoldingSell,
}: MarketOverviewPanelProps) => {
  
  // State for the holdings/limits tab
  const [holdingsTabIndex, setHoldingsTabIndex] = useState(0);

  const marketTabsProps = useMemo(
    () =>
      MARKET_TYPES.map((type) => {
        const { narrative, highlights } = MARKET_DETAILS[type];

        return {
          label: type,
          mainContent: (
            <TradingOverview
              key={type}
              marketType={type}
              instruments={instruments.filter((instrument) => instrument.market === type)}
              onBuy={onLeaderBuy}
              highlights={highlights}
              narrative={narrative}
              isLoading={isMarketDataLoading}
            />
          ),
        };
      }),
    [instruments, isMarketDataLoading, onLeaderBuy],
  );

  // Tabs for MyHoldings and MyLimits
  const holdingsTabsProps = useMemo(
    () => [
      {
        label: "MyHoldings",
        mainContent: (
          <MyHoldings
            key="my-holdings"
            holdings={holdings}
            onSell={onHoldingSell}
          />
        ),
      },
      {
        label: "MyLimits",
        mainContent: <MyLimits key="my-limits" />,
      },
    ],
    [holdings, onHoldingSell],
  );

  const selectedMarketTabIndex = MARKET_TYPES.indexOf(marketType);

  return (
    <div className="min-w-0 space-y-6 rounded-3xl border border-white/10 bg-white/5 p-6 shadow-2xl backdrop-blur-sm">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold text-emerald-200 sm:text-2xl">Market overview</h2>
        <div className="flex items-center gap-3">
          {isMarketDataLoading ? (
            <span className="text-xs font-semibold uppercase tracking-[0.3em] text-slate-400">
              Loading...
            </span>
          ) : marketDataError ? (
            <span className="text-xs font-semibold uppercase tracking-[0.3em] text-red-400">
              Offline
            </span>
          ) : (
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
              <span className="text-xs font-semibold uppercase tracking-[0.3em] text-emerald-300/80">
                Live
              </span>
            </div>
          )}
        </div>
      </div>

      {isMarketDataLoading && instruments.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-6 rounded-2xl border border-white/10 bg-white/5 p-12 text-center text-slate-200 backdrop-blur-sm">
          <LottieAnimation
            src="https://lottie.host/f8a26f28-ba4f-4d59-b987-7795fda93c0d/XPBWmMJeD8.lottie"
            className="h-40 w-40"
            loop={true}
            autoplay={true}
          />
          <div className="space-y-2">
            <p className="text-lg font-semibold text-white">Connecting to market data...</p>
            <p className="text-sm text-slate-400">Please wait while we fetch live market data</p>
          </div>
          {marketDataError && (
            <p className="mt-2 text-sm text-red-300">Using fallback data. Error: {marketDataError}</p>
          )}
        </div>
      ) : (
        <>
          <CustomTabs
            background="transparent"
            tabsProps={marketTabsProps}
            selectedIndex={selectedMarketTabIndex}
            onChange={(index) => {
              const nextMarket = MARKET_TYPES[index] ?? MARKET_TYPES[0];
              onMarketChange(nextMarket);
            }}
          />
          
          {/* MyHoldings and MyLimits Tabs */}
          <div className="mt-6">
            <CustomTabs
              background="transparent"
              tabsProps={holdingsTabsProps}
              selectedIndex={holdingsTabIndex}
              onChange={setHoldingsTabIndex}
            />
          </div>
        </>
      )}
    </div>
  );
};

export default MarketOverviewPanel;


