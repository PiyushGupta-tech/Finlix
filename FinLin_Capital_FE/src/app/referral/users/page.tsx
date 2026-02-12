"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSelector } from "react-redux";
import { useRouter } from "next/navigation";
import { useGetReferredUsersQuery } from "@/app/store/apis/referral/referralApi";
import type { RootState } from "@/app/store/store";
import GenericTable, { type CustomColumnDef } from "@/components/admin/GenericTable/GenericTable";
import { ArrowLeftIcon } from "@heroicons/react/24/outline";

export default function ReferralUsersPage() {
  const user = useSelector((state: RootState) => state.auth.user);
  const router = useRouter();
  const [page, setPage] = useState(1);
  const { data, isLoading, error } = useGetReferredUsersQuery(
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
      field: "userName",
      headerName: "Username",
      cellRenderer: ({ data }) => (
        <Link
          href={`/referral/users/${data?._id ?? ""}`}
          className="font-medium text-emerald-400 hover:text-emerald-300"
        >
          {String(data?.userName ?? "-")}
        </Link>
      ),
    },
    {
      field: "name",
      headerName: "Name",
      cellRenderer: ({ data }) =>
        `${data?.firstName ?? ""} ${data?.lastName ?? ""}`.trim() || "-",
    },
    { field: "email", headerName: "Email" },
    {
      field: "kycStatus",
      headerName: "KYC",
      cellRenderer: ({ data }) => (
        <span
          className={`rounded px-2 py-1 text-xs ${
            data?.kycStatus === "verified"
              ? "bg-emerald-500/20 text-emerald-400"
              : data?.kycStatus === "rejected"
              ? "bg-red-500/20 text-red-400"
              : "bg-amber-500/20 text-amber-400"
          }`}
        >
          {String(data?.kycStatus ?? "pending")}
        </span>
      ),
    },
    {
      field: "totalSubscriptions",
      headerName: "Subscriptions",
      cellRenderer: ({ data }) => <>{data?.totalSubscriptions ?? 0}</>,
    },
    {
      field: "activeSubscriptions",
      headerName: "Active",
      cellRenderer: ({ data }) => <>{data?.activeSubscriptions ?? 0}</>,
    },
    {
      field: "createdAt",
      headerName: "Joined",
      cellRenderer: ({ data }) => {
        const d = data?.createdAt;
        return d ? new Date(d as string).toLocaleDateString() : "-";
      },
    },
  ];

  const rowData = (data?.data ?? []).map((u) => ({
    ...u,
    name: `${u.firstName ?? ""} ${u.lastName ?? ""}`.trim() || (u.userName ?? ""),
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

        <h1 className="text-3xl font-bold">Referred Users</h1>
        <p className="mt-2 text-slate-400">
          Users who signed up using your referral code.
        </p>

        <div className="mt-8">
          {isLoading ? (
            <div className="h-64 animate-pulse rounded-xl border border-white/10 bg-white/5" />
          ) : error ? (
            <p className="text-red-400">Failed to load users.</p>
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
