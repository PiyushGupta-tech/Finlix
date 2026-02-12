"use client";

import Link from "next/link";
import { useSelector } from "react-redux";
import {
  UserGroupIcon,
  CurrencyRupeeIcon,
  ChartBarIcon,
  ClipboardDocumentIcon,
  ArrowRightIcon,
} from "@heroicons/react/24/outline";
import { useGetReferralDashboardQuery, useGetReferralCodeQuery, useCreateSubReferralMutation } from "@/app/store/apis/referral/referralApi";
import type { RootState } from "@/app/store/store";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Button, Field, Input, Label } from "@headlessui/react";
import { toast } from "react-toastify";

const formatCurrency = (n: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(n);

export default function ReferralDashboardPage() {
  const user = useSelector((state: RootState) => state.auth.user);
  const router = useRouter();
  const [showCreate, setShowCreate] = useState(false);
  const [createdReferral, setCreatedReferral] = useState<{
    referralCode: string;
    userName: string;
    tempPassword?: string;
  } | null>(null);
  const [createForm, setCreateForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phoneNumber: "",
    referralCommission: 10,
  });
  const { data: dashboard, isLoading, error } = useGetReferralDashboardQuery(undefined, {
    skip: user?.role !== "referral",
  });
  const { data: codeData } = useGetReferralCodeQuery(undefined, {
    skip: user?.role !== "referral",
  });
  const [createSubReferral, { isLoading: isCreating }] = useCreateSubReferralMutation();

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

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center text-red-400">
        You do not have access to the referral panel.
      </div>
    );
  }

  const kpis = [
    {
      label: "Total Referrals",
      value: dashboard?.totalReferrals ?? 0,
      icon: UserGroupIcon,
      href: "/referral/users",
    },
    {
      label: "Sub Referrals",
      value: dashboard?.totalSubReferrals ?? 0,
      icon: UserGroupIcon,
      href: "/referral/referrals",
    },
    {
      label: "Active Subscriptions",
      value: dashboard?.activeSubscriptions ?? 0,
      icon: ChartBarIcon,
      href: "/referral/subscriptions",
    },
    {
      label: "Total Earnings",
      value: formatCurrency(dashboard?.totalEarnings ?? 0),
      icon: CurrencyRupeeIcon,
      href: "/referral/earnings",
    },
    {
      label: "Pending Earnings",
      value: formatCurrency(dashboard?.pendingEarnings ?? 0),
      icon: CurrencyRupeeIcon,
      sub: true,
    },
  ];

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const result = await createSubReferral({
        firstName: createForm.firstName || undefined,
        lastName: createForm.lastName || undefined,
        email: createForm.email,
        phoneNumber: createForm.phoneNumber,
        referralCommission: createForm.referralCommission,
      }).unwrap();
      setCreatedReferral({
        referralCode: result.referralCode,
        userName: result.userName,
        tempPassword: result.tempPassword,
      });
      toast.success("Referral created successfully");
      setCreateForm({
        firstName: "",
        lastName: "",
        email: "",
        phoneNumber: "",
        referralCommission: 10,
      });
    } catch (err: unknown) {
      const msg = (err as { data?: { message?: string } })?.data?.message ?? "Failed to create referral";
      toast.error(msg);
    }
  };

  return (
    <section className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-800 py-12 text-white">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <header className="mb-12">
          <h1 className="text-3xl font-bold">Referral Dashboard</h1>
          <p className="mt-2 text-slate-300">
            Track your referrals, subscriptions, and earnings.
          </p>
        </header>

        {codeData && (
          <div className="mb-8 rounded-xl border border-white/10 bg-white/5 p-6 backdrop-blur-sm">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-semibold text-emerald-300">Your Referral Code</h2>
                <p className="mt-1 font-mono text-2xl font-bold">{codeData.code}</p>
                <p className="mt-2 text-sm text-slate-400">
                  Share: {codeData.shareUrl}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(codeData.shareUrl);
                  }}
                  className="rounded-lg border border-emerald-400/50 px-4 py-2 text-sm font-semibold text-emerald-300 hover:bg-emerald-400/10"
                >
                  Copy Link
                </button>
                <button
                  onClick={() => {
                    setShowCreate(true);
                    setCreatedReferral(null);
                  }}
                  className="rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-600"
                >
                  Create Referral
                </button>
              </div>
            </div>
          </div>
        )}

        {isLoading ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="h-32 animate-pulse rounded-xl border border-white/10 bg-white/5"
              />
            ))}
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {kpis.map((kpi) => {
              const Icon = kpi.icon;
              const content = (
                <div
                  className={`rounded-xl border border-white/10 bg-white/5 p-6 backdrop-blur-sm transition hover:border-emerald-400/30 ${
                    kpi.href ? "cursor-pointer" : ""
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <Icon className="h-8 w-8 text-emerald-400" />
                    {kpi.href && (
                      <ArrowRightIcon className="h-4 w-4 text-slate-400" />
                    )}
                  </div>
                  <p className="mt-4 text-2xl font-bold">{kpi.value}</p>
                  <p className="text-sm text-slate-400">{kpi.label}</p>
                  {kpi.sub && (
                    <p className="mt-1 text-xs text-amber-400">
                      Awaiting conversion
                    </p>
                  )}
                </div>
              );
              return kpi.href ? (
                <Link key={kpi.label} href={kpi.href}>
                  {content}
                </Link>
              ) : (
                <div key={kpi.label}>{content}</div>
              );
            })}
          </div>
        )}

        <div className="mt-12 grid gap-6 sm:grid-cols-3">
          <Link
            href="/referral/referrals"
            className="flex items-center gap-4 rounded-xl border border-white/10 bg-white/5 p-6 backdrop-blur-sm transition hover:border-emerald-400/30"
          >
            <UserGroupIcon className="h-10 w-10 text-emerald-400" />
            <div>
              <p className="font-semibold">My Referrals</p>
              <p className="text-sm text-slate-400">Referrals you created</p>
            </div>
            <ArrowRightIcon className="ml-auto h-5 w-5 text-slate-500" />
          </Link>
          <Link
            href="/referral/users"
            className="flex items-center gap-4 rounded-xl border border-white/10 bg-white/5 p-6 backdrop-blur-sm transition hover:border-emerald-400/30"
          >
            <UserGroupIcon className="h-10 w-10 text-emerald-400" />
            <div>
              <p className="font-semibold">View Referred Users</p>
              <p className="text-sm text-slate-400">See all users you&apos;ve referred</p>
            </div>
            <ArrowRightIcon className="ml-auto h-5 w-5 text-slate-500" />
          </Link>
          <Link
            href="/referral/subscriptions"
            className="flex items-center gap-4 rounded-xl border border-white/10 bg-white/5 p-6 backdrop-blur-sm transition hover:border-emerald-400/30"
          >
            <ClipboardDocumentIcon className="h-10 w-10 text-emerald-400" />
            <div>
              <p className="font-semibold">Subscriptions</p>
              <p className="text-sm text-slate-400">Challenge participations</p>
            </div>
            <ArrowRightIcon className="ml-auto h-5 w-5 text-slate-500" />
          </Link>
          <Link
            href="/referral/earnings"
            className="flex items-center gap-4 rounded-xl border border-white/10 bg-white/5 p-6 backdrop-blur-sm transition hover:border-emerald-400/30"
          >
            <CurrencyRupeeIcon className="h-10 w-10 text-emerald-400" />
            <div>
              <p className="font-semibold">Earnings</p>
              <p className="text-sm text-slate-400">Commission history</p>
            </div>
            <ArrowRightIcon className="ml-auto h-5 w-5 text-slate-500" />
          </Link>
        </div>

        {showCreate && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
            <div className="w-full max-w-md rounded-xl border border-white/10 bg-slate-900 p-6">
              <h2 className="mb-4 text-lg font-semibold text-white">Create Referral</h2>
              <form onSubmit={handleCreate} className="space-y-4">
                <Field>
                  <Label className="block text-sm text-slate-300">First Name</Label>
                  <Input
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
                  <Label className="block text-sm text-slate-300">Phone Number</Label>
                  <Input
                    required
                    value={createForm.phoneNumber}
                    onChange={(e) =>
                      setCreateForm((p) => ({ ...p, phoneNumber: e.target.value }))
                    }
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
                {createdReferral && (
                  <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-200">
                    <p className="font-semibold">Referral created</p>
                    <p>Username: {createdReferral.userName}</p>
                    <p>Code: {createdReferral.referralCode}</p>
                    {createdReferral.tempPassword && (
                      <p>Temp Password: {createdReferral.tempPassword}</p>
                    )}
                  </div>
                )}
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
                    Close
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
