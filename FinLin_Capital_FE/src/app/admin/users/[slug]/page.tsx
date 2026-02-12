"use client";

import { use, useMemo, useState } from "react";
import { CheckCircleIcon, ClockIcon, XCircleIcon, KeyIcon } from "@heroicons/react/20/solid";

import {
  useGetAdminUserDetailsQuery,
  useChangeUserPasswordMutation,
  type AdminUserChallenge,
  type AdminUserTrade,
} from "@/app/store/apis/admin/users";
import CustomDialog from "@/components/CustomDialog/CustomDialog";
import { encryptLoginCredential } from "@/utils/loginEncryption";

type PageProps = {
  params: Promise<{ slug: string }>;
};

type StatEntry = {
  label: string;
  value: string | number;
  highlight?: "positive" | "negative";
};

export default function UserDetailPage({ params }: PageProps) {
  // Unwrap async params (Next.js 15+)
  const { slug } = use(params);
  const {
    data: userDetails,
    isLoading,
    isFetching,
    error,
  } = useGetAdminUserDetailsQuery(slug);
  const [showPasswordDialog, setShowPasswordDialog] = useState(false);

  const normalizedName = useMemo(() => {
    if (!userDetails) {
      return slug;
    }
    return userDetails.name ?? userDetails.Name ?? userDetails.userName ?? slug;
  }, [userDetails, slug]);

  const stats = useMemo<StatEntry[]>(() => {
    if (!userDetails) {
      return [];
    }
    const safeNumber = (value: unknown) =>
      typeof value === "number" ? value : undefined;

    const activeChallenges = safeNumber(userDetails.activeChallenges);
    const totalChallenges = safeNumber(userDetails.totalChallengesBought);
    const totalWithdrawal = safeNumber(userDetails.totalWithdrawal);
    const totalPL = safeNumber(userDetails.totalPL);

    return [
      {
        label: "Active Challenges",
        value: activeChallenges ?? "—",
      },
      {
        label: "Total Challenges Bought",
        value: totalChallenges ?? "—",
      },
      {
        label: "Total Withdrawal",
        value:
          totalWithdrawal !== undefined
            ? `₹${totalWithdrawal.toLocaleString("en-IN")}`
            : "—",
      },
      {
        label: "Total P/L",
        value:
          totalPL !== undefined
            ? `₹${totalPL.toLocaleString("en-IN")}`
            : "—",
        highlight:
          totalPL !== undefined
            ? totalPL >= 0
              ? "positive"
              : "negative"
            : undefined,
      },
    ];
  }, [userDetails]);

  const booleanStatuses = useMemo(
    () => [
      {
        label: "Account status",
        value: Boolean(userDetails?.isActive),
        description: "Toggle trader access to the funded workspace.",
      },
      {
        label: "Bank details verified",
        value: Boolean(userDetails?.bankDetailsExist),
        description: "Required to process withdrawals and refunds.",
      },
      {
        label: "Angel One connected",
        value: Boolean(userDetails?.connectedWithAngelOne),
        description: "SmartAPI integration for direct order routing.",
      },
    ],
    [userDetails],
  );

  const challenges = useMemo(
    () => userDetails?.challenges ?? userDetails?.Challenges ?? [],
    [userDetails],
  );
  console.log(challenges)
  const transactionHistory = useMemo(
    () => userDetails?.transactionHistory ?? [],
    [userDetails],
  );

  const contactItems = useMemo(() => {
    if (!userDetails) {
      return [];
    }
    const email = userDetails.email ?? userDetails.Email ?? "Not provided";
    const phone =
      userDetails.phoneNumber !== undefined
        ? String(userDetails.phoneNumber)
        : "Not provided";
    // Format joined date for display (currently not used in return array)
    // const joinedIso =
    //   userDetails.joinedAt ??
    //   (typeof userDetails.Joined === "string" ? userDetails.Joined : undefined);
    // const joinedDisplay = joinedIso
    //   ? new Intl.DateTimeFormat("en-IN", {
    //       year: "numeric",
    //       month: "long",
    //       day: "numeric",
    //     }).format(new Date(joinedIso))
    //   : "Not captured";

    return [
      { label: "Email", value: email },
      { label: "Phone", value: phone },
      { label: "Name", value: userDetails.Name },
    ];
  }, [userDetails]);

  if (isLoading) {
    return (
      <section className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-800 py-12">
        <div className="mx-auto max-w-5xl px-6 lg:px-8 space-y-6">
          <div className="animate-pulse space-y-6">
            <div className="h-40 rounded-3xl border border-white/10 bg-white/5" />
            <div className="h-32 rounded-3xl border border-white/10 bg-white/5" />
            <div className="h-48 rounded-3xl border border-white/10 bg-white/5" />
          </div>
        </div>
      </section>
    );
  }

  if (error || !userDetails) {
    return (
      <section className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-950 via-slate-900 to-slate-800 px-6 py-12">
        <div className="max-w-xl space-y-4 rounded-3xl border border-red-500/30 bg-red-500/10 p-10 text-center text-red-100 shadow-2xl">
          <h1 className="text-2xl font-semibold">User details unavailable</h1>
          <p className="text-sm text-red-100/80">
            We couldn&apos;t fetch details for <span className="font-semibold">{slug}</span>.
            Please refresh or return to the directory to try again.
          </p>
        </div>
      </section>
    );
  }

  const isActive = Boolean(userDetails.isActive);

  return (
    <section className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-800 py-12 text-white">
      <div className="mx-auto max-w-5xl px-6 lg:px-8 space-y-10">
        <header className="relative overflow-hidden rounded-3xl border border-white/10 bg-white/5 p-8 shadow-2xl backdrop-blur">
          <div className="pointer-events-none absolute -top-36 right-0 h-72 w-72 translate-x-10 rounded-full bg-emerald-400/15 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 left-0 h-60 w-60 -translate-x-10 rounded-full bg-indigo-500/10 blur-3xl" />
          <div className="relative space-y-6">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-1 text-xs font-semibold uppercase tracking-[0.3em] text-emerald-300/90">
              Trader Profile
            </span>
            <div className="flex flex-wrap items-start justify-between gap-6">
              <div className="space-y-3">
                <h1 className="text-3xl font-black leading-tight sm:text-5xl">
                  {normalizedName}
                </h1>
                <p className="max-w-xl text-sm text-slate-200/90 sm:text-base">
                  Review contact details, account status, challenges, and transaction
                  activity. Updates here sync instantly with the funded desk workflow.
                </p>
              </div>
              <span
                className={`rounded-full px-4 py-2 text-xs font-semibold uppercase tracking-[0.3em] ${
                  isActive
                    ? "bg-emerald-400/10 text-emerald-200 ring-1 ring-emerald-400/40"
                    : "bg-red-400/10 text-red-200 ring-1 ring-red-400/40"
                }`}
              >
                {isActive ? "Active" : "Inactive"}
              </span>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              {contactItems.map((item) => (
                <div
                  key={item.label}
                  className="rounded-2xl border border-white/10 bg-slate-900/60 p-5 shadow-lg"
                >
                  <p className="text-xs font-semibold uppercase tracking-[0.3em] text-emerald-300/70">
                    {item.label}
                  </p>
                  <p className="mt-2 text-lg font-semibold text-white">{item.value}</p>
                </div>
              ))}
            </div>
          </div>
        </header>

        <section className="rounded-3xl border border-white/10 bg-white/5 p-8 shadow-2xl backdrop-blur-sm">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h2 className="text-2xl font-semibold text-emerald-200 sm:text-3xl">
              Performance overview
            </h2>
            {isFetching && (
              <span className="text-xs font-semibold uppercase tracking-[0.3em] text-emerald-300/80">
                Refreshing…
              </span>
            )}
          </div>
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {stats.map((stat) => {
              const tone =
                stat.highlight === "positive"
                  ? "text-emerald-300"
                  : stat.highlight === "negative"
                    ? "text-red-300"
                    : "text-white";
              return (
                <div
                  key={stat.label}
                  className="rounded-2xl border border-white/10 bg-slate-900/60 p-5 shadow-lg"
                >
                  <p className="text-xs font-semibold uppercase tracking-[0.3em] text-emerald-300/70">
                    {stat.label}
                  </p>
                  <p className={`mt-3 text-2xl font-bold ${tone}`}>{stat.value}</p>
                </div>
              );
            })}
          </div>
        </section>

        <section className="grid gap-6 lg:grid-cols-3">
          {booleanStatuses.map((status) => (
            <BooleanCard key={status.label} {...status} />
          ))}
        </section>

        <PasswordChangeSection
          userName={slug}
          onOpenDialog={() => setShowPasswordDialog(true)}
        />

        <ChallengeSection challenges={challenges} />
        <TransactionHistorySection history={transactionHistory} />

        <PasswordChangeDialog
          showDialog={showPasswordDialog}
          onClose={() => setShowPasswordDialog(false)}
          userName={slug}
        />
      </div>
    </section>
  );
}

type BooleanCardProps = {
  label: string;
  value: boolean;
  description: string;
};

function BooleanCard({ label, value, description }: BooleanCardProps) {
  const Icon = value ? CheckCircleIcon : XCircleIcon;
  const iconClasses = value ? "text-emerald-300" : "text-red-300";
  return (
    <div className="rounded-3xl border border-white/10 bg-white/5 p-6 shadow-2xl backdrop-blur-lg">
      <div className="flex items-center gap-3">
        <Icon className={`h-6 w-6 ${iconClasses}`} />
        <div>
          <p className="text-sm font-semibold text-white">{label}</p>
          <p className="text-xs text-slate-200/70">{description}</p>
        </div>
      </div>
      <span
        className={`mt-4 inline-flex rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-[0.3em] ${
          value
            ? "bg-emerald-400/10 text-emerald-200 ring-1 ring-emerald-400/40"
            : "bg-red-400/10 text-red-200 ring-1 ring-red-400/40"
        }`}
      >
        {value ? "Enabled" : "Disabled"}
      </span>
    </div>
  );
}

type ChallengeSectionProps = {
  challenges: AdminUserChallenge[];
};

function ChallengeSection({ challenges }: ChallengeSectionProps) {
  if (!challenges.length) {
    return (
      <section className="rounded-3xl border border-dashed border-white/20 bg-white/5 p-10 text-center text-slate-200">
        <p className="text-sm font-medium">
          No challenge history recorded yet. Once the trader joins a challenge, you&apos;ll
          be able to track phase progress and trade logs here.
        </p>
      </section>
    );
  }

  return (
    <section className="space-y-6">
      <h2 className="text-2xl font-semibold text-emerald-200 sm:text-3xl">
        Challenge history
      </h2>
      <div className="space-y-6">
        {challenges.map((challenge, index) => (
          <ChallengeCard
            key={challenge.id ?? challenge.name ?? challenge.Name ?? index}
            challenge={challenge}
          />
        ))}
      </div>
    </section>
  );
}

type ChallengeCardProps = {
  challenge: AdminUserChallenge;
};

function ChallengeCard({ challenge }: ChallengeCardProps) {
  const challengeName = challenge.name ?? challenge.Name ?? "Challenge";
  const phase = challenge.phase ?? challenge.Phase ?? "—";
  const isActive = Boolean(challenge.isActive);
  const tradeHistory = challenge.tradingHistory ?? challenge.trades ?? [];
  const hasTrades = tradeHistory.length > 0;
  const hasMetrics = Array.isArray(challenge.metrics) && challenge.metrics.length > 0;

  return (
    <div className="space-y-5 rounded-3xl border border-white/10 bg-white/5 p-6 shadow-2xl backdrop-blur-sm">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="text-xl font-semibold text-white sm:text-2xl">
            {challengeName}
          </h3>
          <div className="mt-1 flex flex-wrap items-center gap-3 text-sm text-slate-200/80">
            {phase !== "—" && (
              <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.3em] text-emerald-300/80">
                <ClockIcon className="h-3.5 w-3.5" />
                Phase {phase}
              </span>
            )}
          </div>
        </div>
        <span
          className={`rounded-full px-4 py-2 text-xs font-semibold uppercase tracking-[0.3em] ${
            isActive
              ? "bg-emerald-400/10 text-emerald-200 ring-1 ring-emerald-400/40"
              : "bg-red-400/10 text-red-200 ring-1 ring-red-400/40"
          }`}
        >
          {isActive ? "Active" : "Inactive"}
        </span>
      </div>

      {hasMetrics && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {challenge.metrics!.map((metric) => (
            <div
              key={metric.label}
              className="rounded-2xl border border-white/10 bg-slate-900/50 p-4 shadow-inner"
            >
              <p className="text-xs font-semibold uppercase tracking-[0.3em] text-emerald-300/70">
                {metric.label}
              </p>
              <p className="mt-2 text-lg font-semibold text-white">{metric.value}</p>
            </div>
          ))}
        </div>
      )}

      {hasTrades ? (
        <div className="space-y-3 rounded-2xl border border-white/10 bg-slate-950/60 p-4 shadow-inner">
          <h4 className="text-sm	font-semibold uppercase tracking-[0.3em] text-emerald-300/80">
            Trade history
          </h4>
          <div className="space-y-3">
            {tradeHistory.map((trade, index) => (
              <TradeRow
                key={`${trade.name ?? trade.tradeType ?? index}-${index}`}
                trade={trade}
              />
            ))}
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-white/10 bg-slate-950/60 p-4 text-sm text-slate-200/80">
          No trades recorded yet for this challenge.
        </div>
      )}
    </div>
  );
}

type TradeRowProps = {
  trade: AdminUserTrade;
};

function TradeRow({ trade }: TradeRowProps) {
  const earned =
    trade.earnedAmount !== undefined
      ? `₹${Number(trade.earnedAmount).toLocaleString("en-IN")}`
      : trade.profit ?? "—";
  const symbol = trade.name ?? "—";
  return (
    <div className="grid gap-3 rounded-2xl border border-white/10 bg-slate-900/40 p-4 text-sm text-slate-200/90 sm:grid-cols-5">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-emerald-300/70">
          Symbol
        </p>
        <p className="mt-1 text-white">{trade.stockSymbol}</p>
      </div>
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-emerald-300/70">
          Trade type
        </p>
        <p className="mt-1 text-white">{trade.tradeType ?? "—"}</p>
      </div>
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-emerald-300/70">
          Bought at
        </p>
        <p className="mt-1 text-white">{trade.boughtAt ?? "—"}</p>
      </div>
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-emerald-300/70">
          Sold at
        </p>
        <p className="mt-1 text-white">{trade.soldAt ?? "—"}</p>
      </div>
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-emerald-300/70">
          P/L
        </p>
        <p className="mt-1 text-white">{earned}</p>
      </div>
    </div>
  );
}

type TransactionHistorySectionProps = {
  history: AdminUserTrade[];
};

function TransactionHistorySection({ history }: TransactionHistorySectionProps) {
  return (
    <section className="rounded-3xl border border-white/10 bg-white/5 p-8 shadow-2xl backdrop-blur-sm">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="text-2xl font-semibold text-emerald-200 sm:text-3xl">
          Transaction history
        </h2>
      </div>
      {history.length === 0 ? (
        <p className="mt-4 text-sm text-slate-200/80">
          No transactions have been recorded for this trader yet.
        </p>
      ) : (
        <div className="mt-6 space-y-4">
          {history.map((entry, index) => (
            <div
              key={index}
              className="rounded-2xl border border-white/10 bg-slate-900/50 p-4 text-sm text-slate-200/90 shadow-inner"
            >
              {Object.keys(entry).length === 0 ? (
                <span className="text-slate-200/70">Empty transaction record</span>
              ) : (
                <dl className="grid gap-3 sm:grid-cols-2">
                  {Object.entries(entry).map(([key, value]) => (
                    <div key={key}>
                      <dt className="text-xs font-semibold uppercase tracking-[0.3em] text-emerald-300/70">
                        {key}
                      </dt>
                      <dd className="mt-1 text-white">{String(value ?? "—")}</dd>
                    </div>
                  ))}
                </dl>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

type PasswordChangeSectionProps = {
  userName: string;
  onOpenDialog: () => void;
};

function PasswordChangeSection({ userName, onOpenDialog }: PasswordChangeSectionProps) {
  return (
    <section className="rounded-3xl border border-white/10 bg-white/5 p-8 shadow-2xl backdrop-blur-sm">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold text-emerald-200 sm:text-3xl">
            Password Management
          </h2>
          <p className="mt-2 text-sm text-slate-200/80">
            Change the user&apos;s password. The new password must meet security requirements.
          </p>
        </div>
        <button
          onClick={onOpenDialog}
          className="inline-flex items-center gap-2 rounded-full bg-emerald-500/10 px-6 py-3 text-sm font-semibold text-emerald-300 ring-1 ring-emerald-400/40 transition hover:bg-emerald-500/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400"
        >
          <KeyIcon className="h-5 w-5" />
          Change Password
        </button>
      </div>
    </section>
  );
}

type PasswordChangeDialogProps = {
  showDialog: boolean;
  onClose: () => void;
  userName: string;
};

function PasswordChangeDialog({ showDialog, onClose, userName }: PasswordChangeDialogProps) {
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const [changePassword, { isLoading }] = useChangeUserPasswordMutation();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(false);

    // Validation
    if (!newPassword || !confirmPassword) {
      setError("Please fill in all fields");
      return;
    }

    if (newPassword.length < 6) {
      setError("Password must be at least 6 characters long");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }

    // Password strength validation
    const hasLower = /[a-z]/.test(newPassword);
    const hasUpper = /[A-Z]/.test(newPassword);
    const hasNumber = /[0-9]/.test(newPassword);
    const hasSpecial = /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(newPassword);

    if (!hasLower || !hasUpper || !hasNumber || !hasSpecial) {
      setError(
        "Password must contain at least one lowercase letter, one uppercase letter, one number, and one special character"
      );
      return;
    }

    try {
      // Encrypt the password before sending (if encryption is enabled)
      let encryptedPassword = newPassword;
      try {
        encryptedPassword = await encryptLoginCredential(newPassword);
      } catch (encryptError) {
        // If encryption fails, use plain text (backend will handle it)
        console.warn("⚠️ Password encryption failed, sending as plain text:", encryptError);
      }

      await changePassword({
        userName,
        newPassword: encryptedPassword,
      }).unwrap();
      setSuccess(true);
      setNewPassword("");
      setConfirmPassword("");
      setTimeout(() => {
        onClose();
        setSuccess(false);
      }, 2000);
    } catch (err: unknown) {
      const errorObj = err as {
        data?: { message?: string };
        message?: string;
      };
      setError(
        errorObj?.data?.message || errorObj?.message || "Failed to change password. Please try again."
      );
    }
  };

  const handleClose = () => {
    if (!isLoading) {
      setNewPassword("");
      setConfirmPassword("");
      setError(null);
      setSuccess(false);
      onClose();
    }
  };

  return (
    <CustomDialog
      showDialog={showDialog}
      onCloseFn={handleClose}
      mainHeader="Change User Password"
    >
      <form onSubmit={handleSubmit} className="space-y-6">
        {error && (
          <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-200">
            {error}
          </div>
        )}

        {success && (
          <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-200">
            Password changed successfully!
          </div>
        )}

        <div className="space-y-4">
          <div>
            <label
              htmlFor="newPassword"
              className="block text-sm font-semibold text-slate-200 mb-2"
            >
              New Password
            </label>
            <input
              id="newPassword"
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              disabled={isLoading || success}
              className="w-full rounded-lg border border-white/10 bg-slate-900/60 px-4 py-3 text-white placeholder-slate-400 focus:border-emerald-400/50 focus:outline-none focus:ring-2 focus:ring-emerald-400/20 disabled:opacity-50 disabled:cursor-not-allowed"
              placeholder="Enter new password"
              required
            />
          </div>

          <div>
            <label
              htmlFor="confirmPassword"
              className="block text-sm font-semibold text-slate-200 mb-2"
            >
              Confirm Password
            </label>
            <input
              id="confirmPassword"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              disabled={isLoading || success}
              className="w-full rounded-lg border border-white/10 bg-slate-900/60 px-4 py-3 text-white placeholder-slate-400 focus:border-emerald-400/50 focus:outline-none focus:ring-2 focus:ring-emerald-400/20 disabled:opacity-50 disabled:cursor-not-allowed"
              placeholder="Confirm new password"
              required
            />
          </div>

          <div className="rounded-lg border border-white/10 bg-slate-900/40 p-4">
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-emerald-300/70 mb-2">
              Password Requirements
            </p>
            <ul className="space-y-1 text-xs text-slate-300">
              <li>• At least 6 characters long</li>
              <li>• Contains at least one lowercase letter</li>
              <li>• Contains at least one uppercase letter</li>
              <li>• Contains at least one number</li>
              <li>• Contains at least one special character</li>
            </ul>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 pt-4">
          <button
            type="button"
            onClick={handleClose}
            disabled={isLoading}
            className="rounded-lg border border-white/10 bg-slate-900/60 px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-900/80 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white/70 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isLoading || success}
            className="rounded-lg bg-emerald-500/10 px-6 py-2.5 text-sm font-semibold text-emerald-300 ring-1 ring-emerald-400/40 transition hover:bg-emerald-500/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isLoading ? "Changing..." : success ? "Changed!" : "Change Password"}
          </button>
        </div>
      </form>
    </CustomDialog>
  );
}
