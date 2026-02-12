import React, { useMemo } from "react";

import { PHASE_HISTORY } from "@/app/admin/phase_history/page";
import { useGetPhaseHistoryQuery } from "@/app/store/apis/admin/phaseHistory";
import GenericTable, { type CustomColumnDef } from "../admin/GenericTable/GenericTable";
import {
  emptyPhaseHistory,
  PhaseHistoryTableInterface,
} from "./PhaseHistoryTable.data";

const PhaseHistoryTable = ({
  phaseHistoryState,
}: {
  phaseHistoryState: string;
}) => {
  const { data, isLoading, isError } = useGetPhaseHistoryQuery();

  const phaseHistoryData = data ?? emptyPhaseHistory;

  const currentRowData = useMemo(() => {
    if (phaseHistoryState === PHASE_HISTORY.one) {
      return phaseHistoryData.phaseOne;
    }
    if (phaseHistoryState === PHASE_HISTORY.two) {
      return phaseHistoryData.phaseTwo;
    }
    if (phaseHistoryState === PHASE_HISTORY.three) {
      return phaseHistoryData.phaseThree;
    }
    return phaseHistoryData.phaseOne;
  }, [phaseHistoryData, phaseHistoryState]);

  const colDefs: CustomColumnDef<PhaseHistoryTableInterface>[] = [
    {
      field: "name",
      headerName: "NAME",
      flex: 1,
      
    },
    {
      field: "activeChallenges",
      headerName: "Active Challenges",
    },
    {
      field: "isActive",
      headerName: "Status",
      cellRenderer: (params: { value?: boolean; data?: PhaseHistoryTableInterface }) => {
        const isActive = params.value;
        const statusText = isActive ? "Active" : "Inactive";
        return (
          <div className="relative group">
            <button
              type="button"
              className={`
                ${
                  isActive
                    ? "bg-green-700 text-white hover:bg-green-600"
                    : "bg-red-700 text-white hover:bg-red-600"
                }
              px-4 py-1.5 text-sm font-semibold rounded-md min-h-[32px]`}
              title={statusText}
            >
              {statusText}
            </button>
            <div className="absolute left-0 bottom-full mb-2 hidden group-hover:block z-50 px-2 py-1 bg-gray-900 text-white text-xs rounded shadow-lg whitespace-nowrap pointer-events-none">
              {statusText}
              <div className="absolute left-4 top-full w-0 h-0 border-l-4 border-r-4 border-t-4 border-transparent border-t-gray-900"></div>
            </div>
          </div>
        );
      },
    },
    {
      field: "totalTradesExecuted",
      headerName: "Total Trades",
    },
  ];

  if (isLoading) {
    return (
      <div className="rounded-md border border-gray-200 bg-white p-6 text-sm text-gray-500">
        Loading phase history...
      </div>
    );
  }

  if (isError) {
    return (
      <div className="rounded-md border border-red-200 bg-red-50 p-6 text-sm text-red-700">
        Unable to load phase history. Please try again later.
      </div>
    );
  }

  return (
    <div>
      <GenericTable
        searchText=""
        columnDefs={colDefs}
        rowData={currentRowData}
      />
    </div>
  );
};

export default PhaseHistoryTable;
