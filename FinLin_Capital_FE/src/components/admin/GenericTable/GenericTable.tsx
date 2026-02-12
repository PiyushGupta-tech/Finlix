"use client";

import { useMemo, useState, useEffect, useRef, useCallback, type ReactNode } from "react";
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  getGroupedRowModel,
  getExpandedRowModel,
  getPaginationRowModel,
  flexRender,
  type ColumnDef,
  type Row,
} from "@tanstack/react-table";
import { ChevronDownIcon, ChevronRightIcon, ChevronLeftIcon, ChevronDoubleLeftIcon, ChevronDoubleRightIcon } from "@heroicons/react/20/solid";

// Custom column definition that matches ag-grid API
export type CustomColumnDef<T> = {
  field?: keyof T | string;
  headerName?: string;
  flex?: number;
  cellClass?: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  cellRenderer?: (params: { value?: any; data?: T }) => ReactNode;
  valueGetter?: (params?: unknown) => unknown;
};

interface GenericTableProps<T extends { name: string }> {
  searchText: string;
  rowData: T[];
  columnDefs: CustomColumnDef<T>[];
  enableGrouping?: boolean;
  getRowClassName?: (row: T) => string;
}

type GroupedRow<T extends { name: string }> = T;

const GenericTable = <T extends { name: string }>({
  searchText,
  rowData,
  columnDefs,
  enableGrouping = false,
  getRowClassName,
}: GenericTableProps<T>) => {
  const groupingEnabled = enableGrouping;
  const [pagination, setPagination] = useState({
    pageIndex: 0,
    pageSize: 20,
  });
  
  // Track previous data length to preserve pagination across data updates
  const prevDataLengthRef = useRef(rowData.length);
  const isUserNavigatingRef = useRef(false);
  const desiredPageIndexRef = useRef(pagination.pageIndex); // Track the page the user wants to be on
  const prevRowDataRef = useRef(rowData); // Track the previous rowData reference
  const isInitialRenderRef = useRef(true); // Track if this is the initial render

  const filteredRowData = useMemo(() => {
    if (!searchText) {
      return rowData;
    }
    const lowerSearch = searchText.toLowerCase();
    return rowData.filter((item) => item.name.toLowerCase().includes(lowerSearch));
  }, [rowData, searchText]);

  // Preserve pagination when data updates (e.g., WebSocket price updates or item removal)
  // Only adjust if current page is out of bounds
  // This effect should NOT interfere with user-initiated page changes
  // NOTE: We intentionally don't include pagination.pageIndex in dependencies
  // to prevent this effect from running when user changes pages
  useEffect(() => {
    const currentDataLength = filteredRowData.length;
    const totalPages = Math.ceil(currentDataLength / pagination.pageSize);
    // Read current page from state (not from dependencies) to avoid re-running on page changes
    const currentPage = pagination.pageIndex;
    
    // If user is actively navigating, don't interfere at all
    // Just update tracking refs and return immediately
    if (isUserNavigatingRef.current) {
      prevDataLengthRef.current = currentDataLength;
      prevRowDataRef.current = rowData;
      return;
    }
    
    // If data length hasn't changed, preserve pagination (likely just price updates)
    // Don't modify pagination at all - just let the table update with new data
    if (currentDataLength === prevDataLengthRef.current) {
      prevDataLengthRef.current = currentDataLength;
      prevRowDataRef.current = rowData;
      return; // Early return - no pagination changes needed
    }
    
    // Data length has changed - need to check if we need to adjust pagination
    // Update refs first
    prevDataLengthRef.current = currentDataLength;
    prevRowDataRef.current = rowData;
    
    // Only adjust pagination if current page is out of bounds
    // This ensures we don't interfere with user navigation
    if (currentPage >= totalPages && totalPages > 0) {
      // Reset to last valid page if current page is out of bounds
      const newPageIndex = Math.max(0, totalPages - 1);
      setPagination((prev) => ({
        ...prev,
        pageIndex: newPageIndex,
      }));
      desiredPageIndexRef.current = newPageIndex;
    } else if (totalPages === 0) {
      // No data - reset to page 0
      setPagination((prev) => ({
        ...prev,
        pageIndex: 0,
      }));
      desiredPageIndexRef.current = 0;
    }
    // If currentPage < totalPages, do nothing - preserve current pagination
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filteredRowData.length, pagination.pageSize, rowData]);

  // Convert ag-grid ColDef to TanStack ColumnDef
  const columns = useMemo<ColumnDef<T, unknown>[]>(() => {
    return columnDefs.map((colDef) => {
      const column: ColumnDef<T, unknown> = {
        id: String(colDef.field || colDef.headerName || "unknown"),
        accessorKey: colDef.field as string,
        header: colDef.headerName || String(colDef.field),
        size: colDef.flex ? colDef.flex * 100 : undefined,
        cell: (info) => {
          // If there's a custom cellRenderer, use it
          if (typeof colDef.cellRenderer === "function") {
            return colDef.cellRenderer({
              value: info.getValue(),
              data: info.row.original,
            });
          }
          
          // Otherwise use default rendering with cellClass
          const value = info.getValue();
          const displayValue = value !== null && value !== undefined ? String(value) : "—";
          
          if (colDef.cellClass) {
            return <span className={colDef.cellClass}>{displayValue}</span>;
          }
          
          return displayValue;
        },
      };

      // Enable grouping for name column if needed
      if (colDef.field === "name" && groupingEnabled) {
        column.enableGrouping = true;
        column.aggregationFn = "unique";
      }

      return column;
    });
  }, [columnDefs, groupingEnabled]);

  // Configure grouping for name column
  const grouping = useMemo(() => {
    if (groupingEnabled && columnDefs.some((col) => col.field === "name")) {
      return ["name"];
    }
    return [];
  }, [columnDefs, groupingEnabled]);

  // Custom pagination change handler that marks user navigation
  const handlePaginationChange = useCallback((updater: typeof pagination | ((prev: typeof pagination) => typeof pagination)) => {
    // Mark that user is navigating - this prevents the useEffect from interfering
    isUserNavigatingRef.current = true;
    
    setPagination((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      // Update desired page index ref immediately to track the page the user wants to be on
      desiredPageIndexRef.current = next.pageIndex;
      return next;
    });
    
    // Use requestAnimationFrame to reset the flag after React has processed the state update
    // This ensures the useEffect doesn't interfere with the user's navigation
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        isUserNavigatingRef.current = false;
      });
    });
  }, []);

  // Create a stable row ID function that uses unique identifiers
  // This ensures TanStack Table properly tracks row changes when only data properties update
  const getRowId = useCallback((row: T) => {
    // Try to use a unique identifier if available
    // For holdings: use tradeId or symbol+token combination
    const rowAny = row as unknown as Record<string, unknown>;
    if (rowAny.tradeId) {
      return String(rowAny.tradeId);
    }
    if (rowAny.symbol && rowAny.token) {
      return `${rowAny.symbol}-${rowAny.token}`;
    }
    if (rowAny.symbol) {
      return String(rowAny.symbol);
    }
    // Fallback to name (required by GenericTable interface)
    return row.name;
  }, []);

  const table = useReactTable({
    data: filteredRowData,
    columns,
    getRowId,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getGroupedRowModel: getGroupedRowModel(),
    getExpandedRowModel: getExpandedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    onPaginationChange: handlePaginationChange,
    state: {
      grouping,
      pagination,
    },
    initialState: {
      expanded: true, // Expand all groups by default
    },
  });

  // Create a data version key that changes when prices or other key properties change
  // This helps force React to re-render the table when data updates
  const dataVersionKey = useMemo(() => {
    return filteredRowData
      .map((row) => {
        const rowAny = row as unknown as Record<string, unknown>;
        const price = rowAny.currentPrice ?? rowAny.ltp ?? 0;
        const id = getRowId(row);
        return `${id}:${price}`;
      })
      .join('|');
  }, [filteredRowData, getRowId]);

  // Debug logging - track when data changes to verify table updates
  useEffect(() => {
    const currentRows = table.getRowModel().rows;
    const firstRowData = currentRows[0]?.original;
    
    console.log("🔍 GenericTable state:", {
      rowDataLength: rowData.length,
      filteredRowDataLength: filteredRowData.length,
      tableRowsLength: currentRows.length,
      columnsCount: columns.length,
      hasData: filteredRowData.length > 0,
      firstRowId: currentRows[0]?.id,
      firstRowPrice: firstRowData ? (firstRowData as unknown as { currentPrice?: number }).currentPrice : undefined,
      dataVersionKey,
    });
  }, [rowData, filteredRowData, table, columns, dataVersionKey]);

  return (
    <div className="w-full overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-slate-950/80 via-slate-900/80 to-slate-950/80 shadow-2xl backdrop-blur-sm">
      <div className="w-full overflow-x-auto">
        <table className="w-full min-w-max">
          <thead>
            {table.getHeaderGroups().map((headerGroup) => (
              <tr
                key={headerGroup.id}
                className="border-b border-white/10 bg-slate-900/60"
              >
                {headerGroup.headers.map((header) => (
                  <th
                    key={header.id}
                    className="whitespace-nowrap px-6 py-4 text-left text-xs font-bold uppercase tracking-[0.2em] text-emerald-300/90"
                    style={{
                      width: header.getSize() !== 150 ? `${header.getSize()}px` : undefined,
                    }}
                  >
                    {header.isPlaceholder
                      ? null
                      : flexRender(header.column.columnDef.header, header.getContext())}
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody key={dataVersionKey}>
            {table.getRowModel().rows.map((row) => {
              // Use stable row ID for key to avoid unnecessary remounts
              // TanStack Table will handle data updates through getRowId and data prop changes
              // The cell renderers will receive fresh data via row.original
              // The tbody key ensures React re-renders when data changes
              if (row.getIsGrouped()) {
                return <GroupedRow key={row.id} row={row} getRowClassName={getRowClassName} />;
              }
              return <RegularRow key={row.id} row={row} getRowClassName={getRowClassName} />;
            })}
          </tbody>
        </table>
      </div>
      {table.getRowModel().rows.length === 0 && filteredRowData.length === 0 && (
        <div className="p-12 text-center">
          <p className="text-lg font-semibold text-white/60">No data available</p>
          {searchText && (
            <p className="mt-2 text-sm text-white/40">
              No results found for &quot;{searchText}&quot;
            </p>
          )}
        </div>
      )}
      
      {/* Pagination Controls */}
      {filteredRowData.length > 0 && (
        <div className="flex items-center justify-between border-t border-white/10 bg-slate-900/40 px-6 py-4">
          <div className="flex items-center gap-2">
            <span className="text-sm text-white/70">
              Page {table.getState().pagination.pageIndex + 1} of{" "}
              {table.getPageCount()}
            </span>
            <span className="text-xs text-white/50">
              ({filteredRowData.length} total rows)
            </span>
          </div>
          
          <div className="flex items-center gap-2">
            <button
              onClick={() => table.setPageIndex(0)}
              disabled={!table.getCanPreviousPage()}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 text-white/70 transition hover:bg-white/10 hover:text-white disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent"
              aria-label="First page"
            >
              <ChevronDoubleLeftIcon className="h-4 w-4" />
            </button>
            <button
              onClick={() => table.previousPage()}
              disabled={!table.getCanPreviousPage()}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 text-white/70 transition hover:bg-white/10 hover:text-white disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent"
              aria-label="Previous page"
            >
              <ChevronLeftIcon className="h-4 w-4" />
            </button>
            
            {/* Page Numbers */}
            <div className="flex items-center gap-1">
              {Array.from({ length: Math.min(5, table.getPageCount()) }, (_, i) => {
                const currentPage = table.getState().pagination.pageIndex;
                const totalPages = table.getPageCount();
                
                let pageNumber: number;
                if (totalPages <= 5) {
                  pageNumber = i;
                } else if (currentPage < 3) {
                  pageNumber = i;
                } else if (currentPage > totalPages - 4) {
                  pageNumber = totalPages - 5 + i;
                } else {
                  pageNumber = currentPage - 2 + i;
                }
                
                return (
                  <button
                    key={`page-${pageNumber}`}
                    onClick={() => {
                      table.setPageIndex(pageNumber);
                    }}
                    className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border text-sm font-medium transition ${
                      pageNumber === currentPage
                        ? "border-emerald-400/40 bg-emerald-400/20 text-emerald-200"
                        : "border-white/10 text-white/70 hover:bg-white/10 hover:text-white"
                    }`}
                    type="button"
                  >
                    {pageNumber + 1}
                  </button>
                );
              })}
            </div>
            
            <button
              onClick={() => table.nextPage()}
              disabled={!table.getCanNextPage()}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 text-white/70 transition hover:bg-white/10 hover:text-white disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent"
              aria-label="Next page"
            >
              <ChevronRightIcon className="h-4 w-4" />
            </button>
            <button
              onClick={() => table.setPageIndex(table.getPageCount() - 1)}
              disabled={!table.getCanNextPage()}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 text-white/70 transition hover:bg-white/10 hover:text-white disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent"
              aria-label="Last page"
            >
              <ChevronDoubleRightIcon className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

function RegularRow<T extends { name: string }>({ 
  row, 
  getRowClassName 
}: { 
  row: Row<T>; 
  getRowClassName?: (row: T) => string;
}) {
  const customClassName = getRowClassName ? getRowClassName(row.original) : "";
  return (
    <tr className={`group border-b border-white/5 transition hover:bg-white/5 ${customClassName}`}>
      {row.getVisibleCells().map((cell) => (
        <td
          key={cell.id}
          className="whitespace-nowrap px-6 py-4 text-sm text-white/90"
        >
          {flexRender(cell.column.columnDef.cell, cell.getContext())}
        </td>
      ))}
    </tr>
  );
}

function GroupedRow<T extends { name: string }>({ 
  row, 
  getRowClassName 
}: { 
  row: Row<T>; 
  getRowClassName?: (row: T) => string;
}) {
  const groupedColumn = row.getVisibleCells().find((cell) => cell.getIsGrouped());
  
  if (!groupedColumn) {
    return <RegularRow row={row} getRowClassName={getRowClassName} />;
      }

      return (
    <tr className="group border-b border-white/5 transition hover:bg-white/5">
      <td
        colSpan={row.getVisibleCells().length}
        className="px-6 py-4 text-sm text-white/90"
      >
        <div className="flex items-center gap-2">
          <button
            onClick={row.getToggleExpandedHandler()}
            className="flex-shrink-0 rounded p-0.5 transition hover:bg-white/10"
            aria-label={row.getIsExpanded() ? "Collapse group" : "Expand group"}
            type="button"
          >
            {row.getIsExpanded() ? (
              <ChevronDownIcon className="h-4 w-4 text-white/60" />
            ) : (
              <ChevronRightIcon className="h-4 w-4 text-white/60" />
            )}
          </button>
          <div className="flex-1">
            {flexRender(groupedColumn.column.columnDef.cell, groupedColumn.getContext())}
          </div>
          <span className="text-xs text-white/40">
            ({row.subRows.length} {row.subRows.length === 1 ? "item" : "items"})
          </span>
        </div>
      </td>
    </tr>
  );
}

export default GenericTable;
