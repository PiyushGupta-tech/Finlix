"use client";

import { useState } from "react";
import Link from "next/link";
import {
  useListReferralsQuery,
  useCreateReferralMutation,
  useUpdateReferralMutation,
  useGetAffiliateSummaryQuery,
} from "@/app/store/apis/admin/referralsApi";
import { Button, Field, Input, Label } from "@headlessui/react";
import { toast } from "react-toastify";
import GenericTable, { type CustomColumnDef } from "@/components/admin/GenericTable/GenericTable";
import { UserPlusIcon, EyeIcon, UserGroupIcon, CurrencyRupeeIcon } from "@heroicons/react/24/outline";

export default function AdminReferralsPage() {
  const [page, setPage] = useState(1);
  const [showCreate, setShowCreate] = useState(false);
  const [createForm, setCreateForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    userName: "",
    password: "",
    referralCode: "",
    referralCommission: 10,
  });

  const { data, isLoading, error } = useListReferralsQuery({ page, limit: 10 });
  const { data: summary } = useGetAffiliateSummaryQuery();
  const [createReferral, { isLoading: isCreating }] = useCreateReferralMutation();
  const [updateReferral] = useUpdateReferralMutation();

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createReferral({
        firstName: createForm.firstName,
        lastName: createForm.lastName,
        email: createForm.email,
        userName: createForm.userName,
        password: createForm.password,
        referralCode: createForm.referralCode || undefined,
        referralCommission: createForm.referralCommission,
      }).unwrap();
      toast.success("Referral user created successfully");
      setShowCreate(false);
      setCreateForm({
        firstName: "",
        lastName: "",
        email: "",
        userName: "",
        password: "",
        referralCode: "",
        referralCommission: 10,
      });
    } catch (err: unknown) {
      const msg = (err as { data?: { message?: string } })?.data?.message ?? "Failed to create referral";
      toast.error(msg);
    }
  };

  const handleToggleActive = async (id: string, current: boolean) => {
    try {
      await updateReferral({
        id,
        body: { referralIsActive: !current },
      }).unwrap();
      toast.success(`Referral ${!current ? "activated" : "deactivated"}`);
    } catch {
      toast.error("Failed to update");
    }
  };

  const columnDefs: CustomColumnDef<Record<string, unknown> & { name: string }>[] = [
    {
      field: "view",
      headerName: "View",
      cellRenderer: ({ data }) => (
        <Link
          href={`/admin/referrals/${data?._id ?? ""}`}
          className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/10 text-emerald-200 transition hover:border-emerald-300 hover:text-emerald-100"
          aria-label={`View details for ${data?.firstName ?? ""} ${data?.lastName ?? ""}`}
        >
          <EyeIcon className="h-4 w-4" />
        </Link>
      ),
    },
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
        <span className="font-mono font-semibold text-emerald-500">
          {String(data?.referralCode ?? "-")}
        </span>
      ),
    },
    {
      field: "parentReferral",
      headerName: "Parent",
      cellRenderer: ({ data }) => {
        const parent = data?.parentReferralId as {
          firstName?: string;
          lastName?: string;
          userName?: string;
          referralCode?: string;
        } | null;
        if (!parent) return "-";
        const name = `${parent.firstName ?? ""} ${parent.lastName ?? ""}`.trim();
        return (
          <span className="text-slate-300">
            {name || parent.userName} • {parent.referralCode}
          </span>
        );
      },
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
      field: "totalSubReferrals",
      headerName: "Sub Referrals",
      cellRenderer: ({ data }) => <>{data?.totalSubReferrals ?? 0}</>,
    },
    {
      field: "totalEarnings",
      headerName: "Earnings",
      cellRenderer: ({ data }) => (
        <>{`₹${Number(data?.totalEarnings ?? 0).toLocaleString()}`}</>
      ),
    },
    {
      field: "referralIsActive",
      headerName: "Active",
      cellRenderer: ({ data }) => {
        const active = data?.referralIsActive !== false;
        const id = data?._id as string;
        return (
          <button
            onClick={() => handleToggleActive(id, active)}
            className={`rounded px-2 py-1 text-xs font-medium ${
              active ? "bg-emerald-500/20 text-emerald-400" : "bg-red-500/20 text-red-400"
            }`}
          >
            {active ? "Yes" : "No"}
          </button>
        );
      },
    },
  ];

  const rowData = (data?.data ?? []).map((r) => ({
    ...r,
    name: `${r.firstName ?? ""} ${r.lastName ?? ""}`.trim() || (r.userName ?? ""),
  }));

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold text-white">Affiliate / Referral Panel</h1>
        <button
          onClick={() => setShowCreate(true)}
          className="inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-600"
        >
          <UserPlusIcon className="h-5 w-5" /> Create Referral
        </button>
      </div>

      {/* Summary KPIs */}
      {summary && (
        <div className="mb-8 grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-white/10 bg-white/5 p-6">
            <div className="flex items-center gap-3">
              <UserGroupIcon className="h-10 w-10 text-emerald-400" />
              <div>
                <p className="text-sm text-slate-400">Total Affiliates</p>
                <p className="text-2xl font-bold text-white">{summary.totalAffiliates}</p>
              </div>
            </div>
          </div>
          <div className="rounded-xl border border-white/10 bg-white/5 p-6">
            <div className="flex items-center gap-3">
              <CurrencyRupeeIcon className="h-10 w-10 text-emerald-400" />
              <div>
                <p className="text-sm text-slate-400">Total Sales from Affiliates</p>
                <p className="text-2xl font-bold text-white">
                  ₹{Number(summary.totalSalesFromAffiliates).toLocaleString()}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
          <div className="w-full max-w-md rounded-xl border border-white/10 bg-slate-900 p-6">
            <h2 className="mb-4 text-lg font-semibold text-white">
              Create Referral User
            </h2>
            <form onSubmit={handleCreate} className="space-y-4">
              <Field>
                <Label className="block text-sm text-slate-300">First Name</Label>
                <Input
                  required
                  value={createForm.firstName}
                  onChange={(e) =>
                    setCreateForm((p) => ({ ...p, firstName: e.target.value }))
                  }
                  className="mt-1 w-full rounded bg-slate-800 px-3 py-2 text-white"
                />
              </Field>
              <Field>
                <Label className="block text-sm text-slate-300">Last Name</Label>
                <Input
                  required
                  value={createForm.lastName}
                  onChange={(e) =>
                    setCreateForm((p) => ({ ...p, lastName: e.target.value }))
                  }
                  className="mt-1 w-full rounded bg-slate-800 px-3 py-2 text-white"
                />
              </Field>
              <Field>
                <Label className="block text-sm text-slate-300">Email</Label>
                <Input
                  type="email"
                  required
                  value={createForm.email}
                  onChange={(e) =>
                    setCreateForm((p) => ({ ...p, email: e.target.value }))
                  }
                  className="mt-1 w-full rounded bg-slate-800 px-3 py-2 text-white"
                />
              </Field>
              <Field>
                <Label className="block text-sm text-slate-300">Username</Label>
                <Input
                  required
                  value={createForm.userName}
                  onChange={(e) =>
                    setCreateForm((p) => ({ ...p, userName: e.target.value }))
                  }
                  className="mt-1 w-full rounded bg-slate-800 px-3 py-2 text-white"
                />
              </Field>
              <Field>
                <Label className="block text-sm text-slate-300">Password</Label>
                <Input
                  type="password"
                  required
                  value={createForm.password}
                  onChange={(e) =>
                    setCreateForm((p) => ({ ...p, password: e.target.value }))
                  }
                  className="mt-1 w-full rounded bg-slate-800 px-3 py-2 text-white"
                />
              </Field>
              <Field>
                <Label className="block text-sm text-slate-300">
                  Referral Code (optional, auto-generated if empty)
                </Label>
                <Input
                  value={createForm.referralCode}
                  onChange={(e) =>
                    setCreateForm((p) => ({
                      ...p,
                      referralCode: e.target.value.toUpperCase(),
                    }))
                  }
                  placeholder="e.g. MAZA001"
                  className="mt-1 w-full rounded bg-slate-800 px-3 py-2 text-white"
                />
              </Field>
              <Field>
                <Label className="block text-sm text-slate-300">
                  Commission % (0-100)
                </Label>
                <Input
                  type="number"
                  min={0}
                  max={100}
                  value={createForm.referralCommission}
                  onChange={(e) =>
                    setCreateForm((p) => ({
                      ...p,
                      referralCommission: Number(e.target.value) || 0,
                    }))
                  }
                  className="mt-1 w-full rounded bg-slate-800 px-3 py-2 text-white"
                />
              </Field>
              <div className="flex gap-2 pt-2">
                <Button
                  type="submit"
                  disabled={isCreating}
                  className="rounded bg-emerald-500 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-600 disabled:opacity-50"
                >
                  {isCreating ? "Creating..." : "Create"}
                </Button>
                <button
                  type="button"
                  onClick={() => setShowCreate(false)}
                  className="rounded border border-white/20 px-4 py-2 text-sm text-slate-300 hover:bg-white/5"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {isLoading ? (
        <div className="h-64 animate-pulse rounded-xl border border-white/10 bg-white/5" />
      ) : error ? (
        <p className="text-red-400">Failed to load referrals.</p>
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
  );
}
