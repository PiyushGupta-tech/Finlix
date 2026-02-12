"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  useGetReferralStatsQuery,
  useUpdateReferralMutation,
} from "@/app/store/apis/admin/referralsApi";
import { Button, Field, Input, Label } from "@headlessui/react";
import { toast } from "react-toastify";
import {
  ArrowLeftIcon,
  UserGroupIcon,
  CurrencyRupeeIcon,
  ChartBarIcon,
  PencilIcon,
} from "@heroicons/react/24/outline";

export default function AdminAffiliateDetailPage() {
  const params = useParams();
  const id = params.id as string;
  const [showEditCommission, setShowEditCommission] = useState(false);
  const [commissionValue, setCommissionValue] = useState<number | null>(null);

  const { data, isLoading, error } = useGetReferralStatsQuery(id);
  const [updateReferral] = useUpdateReferralMutation();

  const handleSaveCommission = async () => {
    if (commissionValue === null || commissionValue < 0 || commissionValue > 100) {
      toast.error("Commission must be between 0 and 100");
      return;
    }
    try {
      await updateReferral({ id, body: { referralCommission: commissionValue } }).unwrap();
      toast.success("Commission updated");
      setShowEditCommission(false);
      setCommissionValue(null);
    } catch {
      toast.error("Failed to update commission");
    }
  };

  if (!id) {
    return (
      <div className="px-4 py-8">
        <Link href="/admin/referrals" className="text-emerald-400 hover:underline">
          ← Back to affiliates
        </Link>
        <p className="mt-4 text-red-400">Invalid affiliate ID.</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="px-4 py-8">
        <Link href="/admin/referrals" className="text-emerald-400 hover:underline">
          ← Back to affiliates
        </Link>
        <p className="mt-4 text-red-400">Affiliate not found.</p>
      </div>
    );
  }

  if (isLoading || !data) {
    return (
      <div className="px-4 py-8">
        <div className="h-64 animate-pulse rounded-xl bg-white/5" />
      </div>
    );
  }

  const user = data.user as {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    userName: string;
    referralCode: string;
    referralCommission: number;
    referralIsActive: boolean;
    parentReferral?: {
      id: string;
      firstName: string;
      lastName: string;
      userName: string;
      referralCode: string;
    } | null;
  };
  const stats = data.stats as {
    totalCustomers: number;
    totalSales: number;
    totalCommission: number;
    activeSubscriptions: number;
    totalSubReferrals?: number;
  };
  const customers = (data.customers ?? []) as Array<{
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    userName: string;
    joinedAt: string;
  }>;
  const recentEarnings = (data.recentEarnings ?? []) as Array<{
    id: string;
    referredUser: { name: string; email: string } | null;
    challengeAmount: number;
    commissionAmount: number;
    commissionPercent: number;
    status: string;
    createdAt: string;
  }>;
  const subReferrals = (data.subReferrals ?? []) as Array<{
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    userName: string;
    referralCode: string;
    referralCommission: number;
    referralIsActive: boolean;
    createdAt: string;
  }>;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <Link
        href="/admin/referrals"
        className="mb-6 inline-flex items-center gap-2 text-sm text-slate-400 hover:text-emerald-400"
      >
        <ArrowLeftIcon className="h-4 w-4" /> Back to Affiliates
      </Link>

      <div className="mb-8">
        <h1 className="text-2xl font-bold text-white">
          {user.firstName} {user.lastName}
        </h1>
        <p className="text-slate-400">@{user.userName} • {user.referralCode}</p>
        {user.parentReferral && (
          <p className="mt-1 text-sm text-slate-500">
            Created by {user.parentReferral.firstName} {user.parentReferral.lastName} (@{user.parentReferral.userName})
          </p>
        )}
      </div>

      {/* KPIs */}
      <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-white/10 bg-white/5 p-6">
          <div className="flex items-center gap-3">
            <UserGroupIcon className="h-10 w-10 text-emerald-400" />
            <div>
              <p className="text-sm text-slate-400">Customers</p>
              <p className="text-2xl font-bold text-white">{stats.totalCustomers}</p>
            </div>
          </div>
        </div>
        <div className="rounded-xl border border-white/10 bg-white/5 p-6">
          <div className="flex items-center gap-3">
            <ChartBarIcon className="h-10 w-10 text-emerald-400" />
            <div>
              <p className="text-sm text-slate-400">Total Sales</p>
              <p className="text-2xl font-bold text-white">
                ₹{Number(stats.totalSales).toLocaleString()}
              </p>
            </div>
          </div>
        </div>
        <div className="rounded-xl border border-white/10 bg-white/5 p-6">
          <div className="flex items-center gap-3">
            <CurrencyRupeeIcon className="h-10 w-10 text-emerald-400" />
            <div>
              <p className="text-sm text-slate-400">Total Commission</p>
              <p className="text-2xl font-bold text-white">
                ₹{Number(stats.totalCommission).toLocaleString()}
              </p>
            </div>
          </div>
        </div>
        <div className="rounded-xl border border-white/10 bg-white/5 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-400">Commission %</p>
              <p className="text-2xl font-bold text-white">{user.referralCommission}%</p>
            </div>
            <button
              onClick={() => {
                setCommissionValue(user.referralCommission);
                setShowEditCommission(true);
              }}
              className="rounded p-2 text-slate-400 hover:bg-white/5 hover:text-emerald-400"
              aria-label="Edit commission"
            >
              <PencilIcon className="h-5 w-5" />
            </button>
          </div>
        </div>
      </div>

      {/* Edit Commission Modal */}
      {showEditCommission && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
          <div className="w-full max-w-sm rounded-xl border border-white/10 bg-slate-900 p-6">
            <h3 className="mb-4 text-lg font-semibold text-white">Edit Commission %</h3>
            <Field>
              <Label className="block text-sm text-slate-300">Commission (0-100)</Label>
              <Input
                type="number"
                min={0}
                max={100}
                value={commissionValue ?? ""}
                onChange={(e) => setCommissionValue(Number(e.target.value) || 0)}
                className="mt-1 w-full rounded bg-slate-800 px-3 py-2 text-white"
              />
            </Field>
            <div className="mt-4 flex gap-2">
              <Button
                onClick={handleSaveCommission}
                className="rounded bg-emerald-500 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-600"
              >
                Save
              </Button>
              <button
                onClick={() => {
                  setShowEditCommission(false);
                  setCommissionValue(null);
                }}
                className="rounded border border-white/20 px-4 py-2 text-sm text-slate-300 hover:bg-white/5"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Customers */}
      <div className="mb-8 rounded-xl border border-white/10 bg-white/5 p-6">
        <h2 className="mb-4 text-lg font-semibold text-white">Customers</h2>
        {customers.length === 0 ? (
          <p className="text-slate-500">No customers yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-white/10 text-left text-slate-400">
                  <th className="pb-3 pr-4">Name</th>
                  <th className="pb-3 pr-4">Email</th>
                  <th className="pb-3 pr-4">Username</th>
                  <th className="pb-3">Joined</th>
                </tr>
              </thead>
              <tbody>
                {customers.map((c) => (
                  <tr key={c.id} className="border-b border-white/5">
                    <td className="py-3 pr-4 text-white">
                      {c.firstName} {c.lastName}
                    </td>
                    <td className="py-3 pr-4 text-slate-300">{c.email}</td>
                    <td className="py-3 pr-4 text-slate-300">@{c.userName}</td>
                    <td className="py-3 text-slate-500">
                      {new Date(c.joinedAt).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Sub Referrals */}
      <div className="mb-8 rounded-xl border border-white/10 bg-white/5 p-6">
        <h2 className="mb-4 text-lg font-semibold text-white">Sub Referrals</h2>
        {subReferrals.length === 0 ? (
          <p className="text-slate-500">No sub referrals yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-white/10 text-left text-slate-400">
                  <th className="pb-3 pr-4">Name</th>
                  <th className="pb-3 pr-4">Email</th>
                  <th className="pb-3 pr-4">Username</th>
                  <th className="pb-3 pr-4">Code</th>
                  <th className="pb-3 pr-4">Commission</th>
                  <th className="pb-3">Joined</th>
                </tr>
              </thead>
              <tbody>
                {subReferrals.map((r) => (
                  <tr key={r.id} className="border-b border-white/5">
                    <td className="py-3 pr-4 text-white">
                      {r.firstName} {r.lastName}
                    </td>
                    <td className="py-3 pr-4 text-slate-300">{r.email}</td>
                    <td className="py-3 pr-4 text-slate-300">@{r.userName}</td>
                    <td className="py-3 pr-4 font-mono text-emerald-400">{r.referralCode}</td>
                    <td className="py-3 pr-4 text-slate-300">{r.referralCommission}%</td>
                    <td className="py-3 text-slate-500">
                      {new Date(r.createdAt).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Recent Earnings */}
      <div className="rounded-xl border border-white/10 bg-white/5 p-6">
        <h2 className="mb-4 text-lg font-semibold text-white">Recent Earnings</h2>
        {recentEarnings.length === 0 ? (
          <p className="text-slate-500">No earnings yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-white/10 text-left text-slate-400">
                  <th className="pb-3 pr-4">Customer</th>
                  <th className="pb-3 pr-4">Sale Amount</th>
                  <th className="pb-3 pr-4">Commission %</th>
                  <th className="pb-3 pr-4">Commission</th>
                  <th className="pb-3 pr-4">Status</th>
                  <th className="pb-3">Date</th>
                </tr>
              </thead>
              <tbody>
                {recentEarnings.map((e) => (
                  <tr key={e.id} className="border-b border-white/5">
                    <td className="py-3 pr-4 text-white">
                      {e.referredUser?.name ?? "-"}
                    </td>
                    <td className="py-3 pr-4 text-slate-300">
                      ₹{Number(e.challengeAmount).toLocaleString()}
                    </td>
                    <td className="py-3 pr-4 text-slate-300">{e.commissionPercent}%</td>
                    <td className="py-3 pr-4 font-medium text-emerald-400">
                      ₹{Number(e.commissionAmount).toLocaleString()}
                    </td>
                    <td className="py-3 pr-4">
                      <span
                        className={`rounded px-2 py-1 text-xs ${
                          e.status === "paid"
                            ? "bg-emerald-500/20 text-emerald-400"
                            : e.status === "pending"
                            ? "bg-amber-500/20 text-amber-400"
                            : "bg-slate-500/20 text-slate-400"
                        }`}
                      >
                        {e.status}
                      </span>
                    </td>
                    <td className="py-3 text-slate-500">
                      {new Date(e.createdAt).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
