"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSelector } from "react-redux";
import { useRouter } from "next/navigation";
import { useGetReferralEarningsQuery } from "@/app/store/apis/referral/referralApi";
import type { RootState } from "@/app/store/store";
import GenericTable, { type CustomColumnDef } from "@/components/admin/GenericTable/GenericTable";
import { ArrowLeftIcon } from "@heroicons/react/24/outline";

export default function ReferralEarningsPage() {
  const user = useSelector((state: RootState) => state.auth.user);
  const router = useRouter();
  const [page, setPage] = useState(1);
  const { data, isLoading, error } = useGetReferralEarningsQuery(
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
    {
      field: "referredUser",
      headerName: "Referred User",
      cellRenderer: ({ data }) => {
        const u = data?.referredUser as { name: string; email: string } | null;
        return u ? `${u.name} (${u.email})` : "-";
      },
    },
    {
      field: "challengeAmount",
      headerName: "Challenge Amount",
      cellRenderer: ({ data }) => (
        <>{`₹${Number(data?.challengeAmount ?? 0).toLocaleString()}`}</>
      ),
    },
    {
      field: "commissionPercent",
      headerName: "Commission %",
      cellRenderer: ({ data }) => <>{data?.commissionPercent ?? 0}%</>,
    },
    {
      field: "commissionAmount",
      headerName: "Earning",
      cellRenderer: ({ data }) => (
        <span className="font-medium text-emerald-400">
          ₹{Number(data?.commissionAmount ?? 0).toLocaleString()}
        </span>
      ),
    },
    {
      field: "status",
      headerName: "Status",
      cellRenderer: ({ data }) => (
        <span
          className={`rounded px-2 py-1 text-xs ${
            data?.status === "paid"
              ? "bg-emerald-500/20 text-emerald-400"
              : data?.status === "approved"
              ? "bg-blue-500/20 text-blue-400"
              : data?.status === "pending"
              ? "bg-amber-500/20 text-amber-400"
              : "bg-slate-500/20 text-slate-400"
          }`}
        >
          {String(data?.status ?? "-")}
        </span>
      ),
    },
    {
      field: "createdAt",
      headerName: "Date",
      cellRenderer: ({ data }) => {
        const d = data?.createdAt;
        return d ? new Date(d as string).toLocaleDateString() : "-";
      },
    },
  ];

  const rowData = (data?.data ?? []).map((r) => {
    const u = r.referredUser as { name: string } | null;
    return { ...r, name: u?.name ?? "-" };
  });

  return (
    <section className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-800 py-12 text-white">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Link
          href="/referral"
          className="mb-6 inline-flex items-center gap-2 text-sm text-slate-400 hover:text-emerald-400"
        >
          <ArrowLeftIcon className="h-4 w-4" /> Back to Dashboard
        </Link>

        <h1 className="text-3xl font-bold">Earnings</h1>
        <p className="mt-2 text-slate-400">
          Commission from referred users&apos; challenge purchases.
        </p>

        <div className="mt-8">
          {isLoading ? (
            <div className="h-64 animate-pulse rounded-xl border border-white/10 bg-white/5" />
          ) : error ? (
            <p className="text-red-400">Failed to load earnings.</p>
          ) : (
            <>
              <div className="mb-4 flex justify-between text-sm text-slate-400">
                <span>Page {data?.pagination?.page ?? 1} of {data?.pagination?.pages ?? 1}</span>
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
              <GenericTable searchText="" rowData={rowData} columnDefs={columnDefs} />
            </>
          )}
        </div>
      </div>
    </section>
  );
}
