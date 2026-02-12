"use client";

import { useMemo } from "react";

import Accordion from "@/components/Accordion/Accordion";
import GenericTable, { type CustomColumnDef } from "../GenericTable/GenericTable";
import {
  ChallengeData,
  TradeHistoryData,
  type TradeHistoryInterface,
} from "./TradeHistory.data";
const TradeHistory = () => {
  const columnDefs = useMemo<CustomColumnDef<TradeHistoryInterface>[]>(
    () => [
      { field: "tradeType", headerName: "TRADE TYPE" },
      {
        field: "name",
        headerName: "STOCK NAME",
        cellRenderer: (params: { value?: string; data?: TradeHistoryInterface }) => (
          <div className="relative group">
            <button
              type="button"
              className="inline-flex items-center rounded-full border border-white/20 bg-white/5 px-3 py-1.5 text-xs font-medium text-white transition hover:border-white/30 hover:bg-white/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/50 min-h-[32px] max-w-full"
              title={params.value ?? ""}
            >
              <span className="truncate">{params.value ?? "—"}</span>
            </button>
            {params.value && (
              <div className="absolute left-0 bottom-full mb-2 hidden group-hover:block z-50 px-2 py-1 bg-gray-900 text-white text-xs rounded shadow-lg whitespace-nowrap pointer-events-none">
                {params.value}
                <div className="absolute left-4 top-full w-0 h-0 border-l-4 border-r-4 border-t-4 border-transparent border-t-gray-900"></div>
              </div>
            )}
          </div>
        ),
      },
      { field: "boughtAt", headerName: "BOUGHT AT/SOLD AT" },
      { field: "soldAt", headerName: "SOLD AT" },
      { field: "earnedAmount", headerName: "EARNED AMOUNT" },
      { field: "profit", headerName: "PROFIT" },
    ],
    []
  );

  const ChallengeTitle = ({ name }: { name: string }) => (
    <div className="flex items-center">
      <div>{name}</div>
      <div className="text-green-600 ml-4 text-sm">Active</div>
    </div>
  );
  return (
    <div>
      <div className="flex flex-col gap-4">
        {ChallengeData.map((el, index) => {
          return (
            <Accordion key={index} title={<ChallengeTitle name={el.name} />}>
              <div className="text-lg my-4 font-bold">

              Phase - One
              </div>
              <GenericTable
                columnDefs={columnDefs}
                rowData={TradeHistoryData}
                searchText=""
              />
            </Accordion>
          );
        })}
      </div>
    </div>
  );
};

export default TradeHistory;
