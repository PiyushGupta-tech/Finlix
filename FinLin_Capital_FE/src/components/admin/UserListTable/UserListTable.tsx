"use client";

import { useMemo } from "react";
import Link from "next/link";
import { EyeIcon } from "@heroicons/react/20/solid";

import GenericTable, { type CustomColumnDef } from "../GenericTable/GenericTable";
import type { AdminUserSummary } from "@/app/store/apis/admin/users";
import type { UserRow } from "./UserListTable.data";
import { formatRupees } from "@/utils/numberFormat";

type UserListTableProps = {
  searchText: string;
  users: AdminUserSummary[];
  isLoading?: boolean;
};

const UserListTable = ({ searchText, users, isLoading = false }: UserListTableProps) => {
  console.log(users)
  const columnDefs = useMemo<CustomColumnDef<UserRow>[]>(
    () => [
      {
        field: "name",
        headerName: "NAME",
        flex: 1.2,
        cellRenderer: (params: { value?: string; data?: UserRow }) => (
          <div className="relative group">
            <button
              type="button"
              className="inline-flex items-center rounded-full border border-white/20 bg-white/5 px-3 py-1.5 text-xs font-semibold text-white transition hover:border-white/30 hover:bg-white/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/50 min-h-[32px] max-w-full"
              title={params.value ?? ""}
            >
              <span className="truncate text-white">{params.value ?? "—"}</span>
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
      {
        field: "userName",
        headerName: "User Name",
        flex: 1.2,
        cellRenderer: (params: { value?: string; data?: UserRow }) => (
          <div className="relative group">
            <button
              type="button"
              className="inline-flex items-center rounded-full border border-white/20 bg-white/5 px-3 py-1.5 text-xs font-semibold text-white transition hover:border-white/30 hover:bg-white/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/50 min-h-[32px] max-w-full"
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
      {
        field: "totalPL",
        headerName: "TOTAL P/L",
        flex: 1,
        cellRenderer: (params: { value?: number; data?: UserRow }) => {
          const value = params.data?.totalPL ?? 0;
          const isProfit = params.data?.profit ?? false;
          return (
            <span className={`font-semibold ${isProfit ? "text-emerald-300" : "text-red-300"}`}>
              {isProfit ? "+" : "-"}{formatRupees(Math.abs(value))}
            </span>
          );
        },
      },
      {
        field: "view",
        headerName: "VIEW",
        flex: 0.6,
        cellRenderer: (params: { value?: unknown; data?: UserRow }) => (
          <Link
            href={`/admin/users/${encodeURIComponent(params.data?.userName ?? "")}`}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/10 text-emerald-200 transition hover:border-emerald-300 hover:text-emerald-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
            aria-label={`View details for ${params.data?.Name ?? ""}`}
          >
            <EyeIcon className="h-4 w-4" />
          </Link>
        ),
      },
    ],
    []
  );

  const rowData: UserRow[] = useMemo(() => {
    if (!users || !users.length) return [];
    return users.map((user) => {
      const totalPL = Math.abs(user.totalPL ?? 0);
      const profit =
        typeof user.Profit === "boolean"
          ? user.Profit
          : typeof user.Profit === "boolean"
            ? user.Profit
            : totalPL >= 0;

      return {
        name: user.name ?? user.Name ?? user.userName,
        Name: user.Name ?? user.name ?? user.userName,
        userName: user.userName,
        totalPL,
        profit,
      };
    });
  }, [users]);

  if (isLoading) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, index) => (
          <div key={index} className="animate-pulse rounded-2xl border border-white/10 bg-white/5 p-6" />
        ))}
      </div>
    );
  }

  if (!rowData.length) {
    return (
      <div className="rounded-2xl border border-dashed border-white/20 bg-white/5 p-10 text-center text-slate-200">
        <p className="text-sm font-medium">
          No users match <span className="text-emerald-300">“{searchText}”</span>.
        </p>
      </div>
    );
  }
  return (
    <div className="w-full">
      <GenericTable columnDefs={columnDefs} rowData={rowData} searchText={searchText} />
    </div>
  );
};

export default UserListTable;
