"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSelector } from "react-redux";
import { useRouter } from "next/navigation";
import { useGetSubReferralsQuery } from "@/app/store/apis/referral/referralApi";
import type { RootState } from "@/app/store/store";
import GenericTable, { type CustomColumnDef } from "@/components/admin/GenericTable/GenericTable";
import { ArrowLeftIcon } from "@heroicons/react/24/outline";

export default function ReferralSubReferralsPage() {
  const user = useSelector((state: RootState) => state.auth.user);
  const router = useRouter();
  const [page, setPage] = useState(1);
  const { data, isLoading, error } = useGetSubReferralsQuery(
    { page, limit: 10 },
    { skip: user?.role !== "referral" }
  );

  useEffect(() => {
    if (!user) {
      router.push("/");
      return;
    }
    if (user.role !== "referral") {
      router.push(user.role === "admin" ? "/admin" : "/user");
    }
  }, [user, router]);

  if (!user || user.role !== "referral") {
    return <div className="min-h-screen flex items-center justify-center text-white">Loading...</div>;
  }

  const columnDefs: CustomColumnDef<Record<string, unknown> & { name: string }>[] = [
    { field: "userName", headerName: "Username" },
    {
      field: "name",
      headerName: "Name",
      cellRenderer: ({ data }) =>
        `${data?.firstName ?? ""} ${data?.lastName ?? ""}`.trim() || "-",
    },
    { field: "email", headerName: "Email" },
    {
      field: "referralCode",
      headerName: "Code",
      cellRenderer: ({ data }) => (
        <span className="font-mono font-semibold text-emerald-400">
          {String(data?.referralCode ?? "-")}
        </span>
      ),
    },
    {
      field: "referralCommission",
      headerName: "Commission %",
      cellRenderer: ({ data }) => <>{data?.referralCommission ?? 0}%</>,
    },
    {
      field: "totalReferrals",
      headerName: "Referrals",
      cellRenderer: ({ data }) => <>{data?.totalReferrals ?? 0}</>,
    },
    {
      field: "referralIsActive",
      headerName: "Active",
      cellRenderer: ({ data }) => (
        <span
          className={`rounded px-2 py-1 text-xs ${
            data?.referralIsActive !== false
              ? "bg-emerald-500/20 text-emerald-400"
              : "bg-red-500/20 text-red-400"
          }`}
        >
          {data?.referralIsActive !== false ? "Yes" : "No"}
        </span>
      ),
    },
    {
      field: "createdAt",
      headerName: "Created",
      cellRenderer: ({ data }) => {
        const d = data?.createdAt;
        return d ? new Date(d as string).toLocaleDateString() : "-";
      },
    },
  ];

  const rowData = (data?.data ?? []).map((r) => ({
    ...r,
    name: `${r.firstName ?? ""} ${r.lastName ?? ""}`.trim() || (r.userName ?? ""),
  }));

  return (
    <section className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-800 py-12 text-white">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Link
          href="/referral"
          className="mb-6 inline-flex items-center gap-2 text-sm text-slate-400 hover:text-emerald-400"
        >
          <ArrowLeftIcon className="h-4 w-4" /> Back to Dashboard
        </Link>

        <h1 className="text-3xl font-bold">My Referrals</h1>
        <p className="mt-2 text-slate-400">
          Referrals created by you.
        </p>

        <div className="mt-8">
          {isLoading ? (
            <div className="h-64 animate-pulse rounded-xl border border-white/10 bg-white/5" />
          ) : error ? (
            <p className="text-red-400">Failed to load referrals.</p>
          ) : (
            <>
              <div className="mb-4 flex justify-between text-sm text-slate-400">
                <span>
                  Page {data?.pagination?.page ?? 1} of {data?.pagination?.pages ?? 1}
                </span>
                <div className="flex gap-2">
                  <button
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={(data?.pagination?.page ?? 1) <= 1}
                    className="rounded px-3 py-1 text-emerald-400 hover:bg-white/5 disabled:opacity-50"
                  >
                    Previous
                  </button>
                  <button
                    onClick={() => setPage((p) => p + 1)}
                    disabled={(data?.pagination?.page ?? 1) >= (data?.pagination?.pages ?? 1)}
                    className="rounded px-3 py-1 text-emerald-400 hover:bg-white/5 disabled:opacity-50"
                  >
                    Next
                  </button>
                </div>
              </div>
              <GenericTable
                searchText=""
                rowData={rowData}
                columnDefs={columnDefs}
              />
            </>
          )}
        </div>
      </div>
    </section>
  );
}
