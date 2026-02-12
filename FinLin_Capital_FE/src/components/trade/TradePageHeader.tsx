"use client";

type TradePageHeaderProps = {
  challengeName: string;
};

export default function TradePageHeader({ challengeName }: TradePageHeaderProps) {
  return (
    <header className="relative overflow-hidden rounded-3xl border border-white/10 bg-white/5 p-8 shadow-2xl backdrop-blur">
      <div className="pointer-events-none absolute -top-36 right-0 h-72 w-72 translate-x-10 rounded-full bg-emerald-400/15 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 left-0 h-60 w-60 -translate-x-10 rounded-full bg-indigo-500/10 blur-3xl" />
      <div className="relative space-y-4">
        <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-1 text-xs font-semibold uppercase tracking-[0.3em] text-emerald-300/90">
          Live Challenge
        </span>
        <h1 className="text-3xl font-black leading-tight sm:text-5xl">
          {challengeName} Trading Desk
        </h1>
        <p className="max-w-2xl text-sm text-slate-200/90 sm:text-base">
          Switch between market types, monitor execution metrics, and route orders with
          the institutional-grade controls used across the Finlix ecosystem.
        </p>
      </div>
    </header>
  );
}

