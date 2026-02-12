"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useSelector } from "react-redux";
import { useGetReferredUserDetailQuery } from "@/app/store/apis/referral/referralApi";
import type { RootState } from "@/app/store/store";
import { ArrowLeftIcon } from "@heroicons/react/24/outline";

export default function ReferralUserDetailPage() {
  const params = useParams();
  const userId = params.userId as string;
  const user = useSelector((state: RootState) => state.auth.user);
  const router = useRouter();
  const { data, isLoading, error } = useGetReferredUserDetailQuery(userId, {
    skip: !userId || user?.role !== "referral",
  });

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

  if (error || !data) {
    return (
      <div className="min-h-screen px-4 py-12">
        <Link href="/referral/users" className="text-emerald-400 hover:underline">
          ← Back to users
        </Link>
        <p className="mt-4 text-red-400">User not found or access denied.</p>
      </div>
    );
  }

  const { user: userData, participations } = data as {
    user: {
      firstName: string;
      lastName: string;
      email: string;
      userName: string;
      phoneNumber?: string;
      kycStatus: string;
      createdAt: string;
      lastLogin?: string;
    };
    participations: Array<{
      id: string;
      challengeName: string;
      accountSize: number;
      challengeCost: number;
      currentPhase: string;
      status: string;
      startDate: string;
      endDate?: string;
      payment: { amount: number; status: string; method: string; createdAt: string } | null;
    }>;
  };

  return (
    <section className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-800 py-12 text-white">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Link
          href="/referral/users"
          className="mb-6 inline-flex items-center gap-2 text-sm text-slate-400 hover:text-emerald-400"
        >
          <ArrowLeftIcon className="h-4 w-4" /> Back to Users
        </Link>

        {isLoading ? (
          <div className="h-64 animate-pulse rounded-xl bg-white/5" />
        ) : (
          <>
            <div className="rounded-xl border border-white/10 bg-white/5 p-6">
              <h1 className="text-2xl font-bold">
                {userData.firstName} {userData.lastName}
              </h1>
              <p className="text-slate-400">@{userData.userName}</p>
              <div className="mt-4 grid gap-2 sm:grid-cols-2">
                <p>
                  <span className="text-slate-500">Email:</span> {userData.email}
                </p>
                {userData.phoneNumber && (
                  <p>
                    <span className="text-slate-500">Phone:</span> {userData.phoneNumber}
                  </p>
                )}
                <p>
                  <span className="text-slate-500">KYC:</span>{" "}
                  <span
                    className={
                      userData.kycStatus === "verified"
                        ? "text-emerald-400"
                        : userData.kycStatus === "rejected"
                        ? "text-red-400"
                        : "text-amber-400"
                    }
                  >
                    {userData.kycStatus}
                  </span>
                </p>
                <p>
                  <span className="text-slate-500">Joined:</span>{" "}
                  {new Date(userData.createdAt).toLocaleDateString()}
                </p>
                {userData.lastLogin && (
                  <p>
                    <span className="text-slate-500">Last login:</span>{" "}
                    {new Date(userData.lastLogin).toLocaleString()}
                  </p>
                )}
              </div>
            </div>

            <h2 className="mt-8 text-xl font-semibold">Subscriptions</h2>
            <div className="mt-4 space-y-4">
              {participations.length === 0 ? (
                <p className="text-slate-500">No subscriptions yet.</p>
              ) : (
                participations.map((p) => (
                  <div
                    key={p.id}
                    className="rounded-xl border border-white/10 bg-white/5 p-4"
                  >
                    <div className="flex flex-wrap justify-between gap-2">
                      <p className="font-medium">{p.challengeName}</p>
                      <span
                        className={`rounded px-2 py-1 text-xs ${
                          p.status === "active"
                            ? "bg-emerald-500/20 text-emerald-400"
                            : p.status === "completed"
                            ? "bg-blue-500/20 text-blue-400"
                            : "bg-slate-500/20 text-slate-400"
                        }`}
                      >
                        {p.status}
                      </span>
                    </div>
                    <p className="mt-2 text-sm text-slate-400">
                      Phase: {p.currentPhase} • Account: ₹{p.accountSize?.toLocaleString()}
                    </p>
                    {p.payment && (
                      <p className="mt-1 text-sm text-slate-500">
                        Paid ₹{p.payment.amount?.toLocaleString()} • {p.payment.status}
                      </p>
                    )}
                    <p className="mt-1 text-xs text-slate-600">
                      Started: {new Date(p.startDate).toLocaleDateString()}
                    </p>
                  </div>
                ))
              )}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
