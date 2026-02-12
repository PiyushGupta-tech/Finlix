import type { ActiveChallengeData } from "@/app/store/slices/user/activeChallengeSlice";

type AccountBalanceCardProps = {
  availableBalance: number;
  challengeName: string;
  activeChallenge: ActiveChallengeData | null;
};

const AccountBalanceCard = ({
  availableBalance,
  challengeName,
  activeChallenge,
}: AccountBalanceCardProps) => (
  <div className="rounded-2xl border border-white/10 bg-slate-950/90 backdrop-blur-md p-4 text-white shadow-xl">
    <div className="flex items-center justify-between gap-4">
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between gap-3 mb-2">
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-emerald-200/80">
            Account Balance
          </p>
          {activeChallenge && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-400/10 px-2 py-0.5 text-xs font-semibold text-emerald-300 ring-1 ring-emerald-400/30 shrink-0">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
              Phase {activeChallenge.phase}
            </span>
          )}
        </div>
        <p className="text-2xl font-bold text-emerald-300 mb-1">
          ₹{availableBalance.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
        </p>
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs text-white/70 truncate">
            {activeChallenge
              ? `${challengeName} • ${activeChallenge.totalTrades} trades`
              : "Balance updates when executions settle"}
          </p>
          {activeChallenge && (
            <p
              className={`text-xs font-semibold shrink-0 ${
                activeChallenge.totalPL >= 0 ? "text-emerald-400" : "text-red-400"
              }`}
            >
              {activeChallenge.totalPL >= 0 ? "+" : ""}₹{activeChallenge.totalPL.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </p>
          )}
        </div>
      </div>
    </div>
  </div>
);

export default AccountBalanceCard;


