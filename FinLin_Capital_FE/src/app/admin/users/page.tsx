"use client";

import { MagnifyingGlassIcon } from "@heroicons/react/20/solid";
import { useMemo, useState } from "react";

import UserListTable from "@/components/admin/UserListTable/UserListTable";
import { useGetAdminUsersQuery } from "@/app/store/apis/admin/users";

export default function UsersPage() {
  const [searchText, setSearchText] = useState("");

  const { data: users = [], isLoading, isFetching, error } = useGetAdminUsersQuery(searchText, {
    skip: false,
  });

  const totalActiveUsers = useMemo(
    () => users.filter((user) => user.isActive).length,
    [users],
  );

  const isBusy = isLoading || isFetching;

  return (
    <section className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-800 py-10 text-white">
      <div className="mx-auto max-w-6xl px-16 lg:px-24 space-y-10">
        <header className="relative overflow-hidden rounded-3xl border border-white/10 bg-white/5 p-8 shadow-2xl backdrop-blur">
          <div className="pointer-events-none absolute -top-32 right-0 h-72 w-72 translate-x-10 rounded-full bg-emerald-400/15 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 left-0 h-60 w-60 -translate-x-10 rounded-full bg-indigo-500/10 blur-3xl" />
          <div className="relative flex flex-col gap-6">
            <div className="flex flex-wrap items-center justify-between gap-6">
              <div className="space-y-4">
                <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-1 text-xs font-semibold uppercase tracking-[0.3em] text-emerald-300/90">
                  Admin Users
                </span>
                <h1 className="text-3xl font-black leading-tight sm:text-5xl">
                  Monitor trader onboarding & account health
                </h1>
                <p className="max-w-2xl text-sm text-slate-200/90 sm:text-base">
                  Search, review, and activate Finlix traders. Every profile includes live P/L,
                  account activity, and connected integrations for quick decisions.
                </p>
              </div>
              <div className="grid gap-4 rounded-2xl border border-white/10 bg-slate-900/60 p-5 text-sm text-slate-200/80">
                <MetricPill label="Total users" value={users.length} />
                <MetricPill label="Active accounts" value={users.length - totalActiveUsers} />
                <MetricPill label="Inactive accounts" value={  totalActiveUsers} />
              </div>
            </div>
            <div className="relative flex items-center">
              <MagnifyingGlassIcon className="pointer-events-none absolute left-4 h-5 w-5 text-emerald-200/70" />
              <input
                className="w-full rounded-2xl border border-white/10 bg-slate-950/60 px-12 py-4 text-sm text-white placeholder:text-slate-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
                type="search"
                value={searchText}
                onChange={(event) => setSearchText(event.target.value)}
                placeholder="Search by trader name or username"
                aria-label="Search users"
              />
            </div>
          </div>
        </header>

        {error ? (
          <div className="rounded-3xl border border-red-500/30 bg-red-500/10 p-8 text-center text-red-100 shadow-2xl">
            <p className="text-sm font-medium">
              Unable to load the user directory right now. Please refresh or try again later.
            </p>
          </div>
        ) : (
          <div className="overflow-hidden rounded-3xl border border-white/10 bg-white/5 shadow-2xl backdrop-blur">
            <div className="flex items-center justify-between p-8 pb-6">
              <h2 className="text-xl font-semibold text-emerald-200 sm:text-2xl">
                User directory
              </h2>
              {isBusy && (
                <span className="text-xs font-semibold uppercase tracking-[0.3em] text-emerald-300/80">
                  Refreshing…
                </span>
              )}
            </div>
            <div className="px-8 pb-0">
              <UserListTable searchText={searchText} users={users} isLoading={isBusy} />
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

type MetricPillProps = {
  label: string;
  value: number;
};

function MetricPill({ label, value }: MetricPillProps) {
  return (
    <div className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 px-4 py-3">
      <span className="text-xs font-semibold uppercase tracking-[0.3em] text-emerald-300/80">
        {label}
      </span>
      <span className="text-lg font-semibold text-white">{value}</span>
    </div>
  );
}
