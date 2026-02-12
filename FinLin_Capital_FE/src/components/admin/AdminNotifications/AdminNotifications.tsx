"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { BellIcon } from "@heroicons/react/24/outline";
import Link from "next/link";

import { useGetTransactionsForChallengesQuery } from "@/app/store/apis/admin/transactionsHistory";
import type { ChallengesHistoryTableInterface } from "@/components/ChallengesHistoryTable/ChallengesHistoryTable.data";

const POLLING_INTERVAL_MS = 60*1000;

const AdminNotifications = () => {
  const [isPanelOpen, setIsPanelOpen] = useState(false);
  const [hasUnread, setHasUnread] = useState(false);
  const [recentlyAddedIds, setRecentlyAddedIds] = useState<string[]>([]);

  const containerRef = useRef<HTMLDivElement>(null);
  const previousPendingIds = useRef<Set<string>>(new Set());
  const hasInitialized = useRef(false);

  const {
    data,
    isLoading,
    isFetching,
    isError,
  } = useGetTransactionsForChallengesQuery(undefined, {
    pollingInterval: POLLING_INTERVAL_MS,
    refetchOnFocus: true,
    refetchOnReconnect: true,
  });

  const pendingRequests: ChallengesHistoryTableInterface[] = useMemo(
    () => data?.Pending ?? [],
    [data],
  );

  useEffect(() => {
    if (!data) {
      return;
    }

    const currentIds = new Set(
      (data.Pending ?? []).map((request) => request.uuid),
    );
    const previousIds = previousPendingIds.current;

    if (!hasInitialized.current) {
      hasInitialized.current = true;
      previousPendingIds.current = new Set(currentIds);
      if (currentIds.size > 0) {
        setHasUnread(true);
        setRecentlyAddedIds(Array.from(currentIds));
      }
      return;
    }

    const newIds = Array.from(currentIds).filter((id) => !previousIds.has(id));
    const removedIds = Array.from(previousIds).filter(
      (id) => !currentIds.has(id),
    );

    if (newIds.length > 0) {
      setHasUnread(true);
      setRecentlyAddedIds(newIds);
    } else if (removedIds.length > 0 && currentIds.size === 0) {
      setRecentlyAddedIds([]);
    }

    previousPendingIds.current = new Set(currentIds);
  }, [data]);

  useEffect(() => {
    if (!isPanelOpen) {
      return;
    }

    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsPanelOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isPanelOpen]);

  const togglePanel = () => {
    setIsPanelOpen((previous) => {
      const next = !previous;
      if (!previous) {
        setHasUnread(false);
      }
      return next;
    });
  };

  const handlePanelClose = () => {
    setIsPanelOpen(false);
  };

  const panelStatusMessage = useMemo(() => {
    if (isError) {
      return "Unable to fetch pending transactions right now.";
    }

    if (isLoading && pendingRequests.length === 0) {
      return "Checking for pending challenge requests...";
    }

    if (pendingRequests.length === 0) {
      return "No pending challenge approvals right now.";
    }

    return null;
  }, [isError, isLoading, pendingRequests.length]);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={togglePanel}
        className="relative flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-white/5 text-white transition hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white/70"
        aria-haspopup="true"
        aria-expanded={isPanelOpen}
        aria-label="Admin notifications"
      >
        <BellIcon className="h-5 w-5" />
        {hasUnread && (
          <span className="absolute -top-1 -right-1 flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-rose-400 opacity-75" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-rose-500" />
          </span>
        )}
      </button>
      {isPanelOpen && (
        <div className="absolute right-0 top-12 w-80 rounded-xl border border-white/10 bg-slate-900 text-white shadow-xl">
          <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
            <p className="text-sm font-semibold uppercase tracking-wide">
              Notifications
            </p>
            {isFetching && (
              <span className="text-xs text-white/60">Syncing…</span>
            )}
          </div>
          <div className="max-h-72 overflow-y-auto px-4 py-3">
            {panelStatusMessage ? (
              <p className="text-sm text-white/60">{panelStatusMessage}</p>
            ) : (
              <ul className="space-y-3">
                {pendingRequests.map((request) => {
                  const isNew = recentlyAddedIds.includes(request.uuid);
                  return (
                    <li
                      key={request.uuid}
                      className="rounded-lg border border-white/10 bg-white/5 p-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-semibold text-white">
                            {request.userName ?? request.name}
                          </p>
                          <p className="text-xs text-white/60">
                            {request.challengeType} • {request.transactionID}
                          </p>
                        </div>
                        {isNew && (
                          <span className="rounded-full bg-brand-100/20 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-brand-100">
                            New
                          </span>
                        )}
                      </div>
                      <p className="mt-2 text-xs text-white/70">
                        Request pending approval. Review the transaction to
                        proceed.
                      </p>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
          <div className="flex items-center justify-between border-t border-white/10 px-4 py-3">
            <p className="text-xs text-white/60">
              {pendingRequests.length} pending
              {pendingRequests.length === 1 ? " request" : " requests"}
            </p>
            <Link
              href="/admin/transactions_history"
              onClick={handlePanelClose}
              className="rounded-lg bg-brand-100 px-3 py-1.5 text-xs font-semibold uppercase tracking-wide text-white transition hover:bg-brand-100/90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white/70"
            >
              Review
            </Link>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminNotifications;
