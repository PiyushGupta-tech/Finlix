'use client';

import type { MarketLeadersInterface } from "./MarketLeaders.data";

type TradingOverviewProps = {
  marketType: MarketLeadersInterface["market"];
  instruments: MarketLeadersInterface[];
  onBuy: (instrument: MarketLeadersInterface) => void;
  highlights: Array<{ label: string; value: string }>;
  narrative: string;
  isLoading?: boolean;
};

export default function TradingOverview({
  marketType,
  highlights,
  narrative,
}: TradingOverviewProps) {
  return (
    <div className="min-w-0 space-y-8">
      

      {/* <MarketLeaders
        instruments={instruments}
        onBuy={onBuy}
        isLoading={isLoading}
      /> */}
    </div>
  );
}

