"use client";

import { useState, type ChangeEvent } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Button, Input } from "@headlessui/react";
import { toast } from "react-toastify";

import CustomDialog from "@/components/CustomDialog/CustomDialog";

import { AppDispatch, RootState } from "../store/store";
import {
  useBuyChallengeMutation,
  useGetAllChallengesQuery,
} from "../store/apis/user/challengesApi";
import { showLoginDialogBox } from "../store/slices/user/authSlice";
import type { CHALLENGES_CARD_DATA_INTERFACE } from "./TempChallenges.data";

export default function TempCards() {
  const dispatch = useDispatch<AppDispatch>();
  const isLoggedIn = useSelector(
    (state: RootState) => state.auth.isAuthenticated,
  );

  const { data, isLoading, isError } = useGetAllChallengesQuery();
  const [buyChallenge, { isLoading: buyingChallenge }] =
    useBuyChallengeMutation();

  const [challengesPurchaseData, setChallengePurchaseKey] =
    useState<CHALLENGES_CARD_DATA_INTERFACE | null>(null);

  const [showPurchaseChallengeDialog, setShowPurchaseChallengeDialog] =
    useState(false);

  const [transactionId, setTransactionID] = useState("");

  // getAllChallenges already transforms the response to return the array directly
  // Ensure it's always an array, even if data is undefined or not an array
  const challenges = Array.isArray(data) ? data : [];
  console.log("Challenges data:", { 
    hasData: !!data, 
    challengesCount: challenges.length, 
    isLoading, 
    isError 
  });
  
  if (isLoading) {
    return (
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 3 }).map((_item, index) => (
          <div
            key={index}
            className="h-full animate-pulse rounded-2xl border border-white/10 bg-white/5 p-6"
          >
            <div className="h-4 w-1/3 rounded-full bg-white/20" />
            <div className="mt-6 h-10 w-1/2 rounded-full bg-white/20" />
            <div className="mt-6 space-y-3">
              <div className="h-3 w-full rounded-full bg-white/10" />
              <div className="h-3 w-3/4 rounded-full bg-white/10" />
              <div className="h-3 w-1/2 rounded-full bg-white/10" />
            </div>
            <div className="mt-8 h-10 w-full rounded-full bg-white/10" />
          </div>
        ))}
      </div>
    );
  }

  if (isError || challenges.length === 0) {
    return (
      <div className="rounded-2xl border border-white/10 bg-white/5 p-10 text-center text-slate-200 backdrop-blur-sm">
        <h3 className="text-xl font-semibold text-white">
          Challenge marketplace is warming up
        </h3>
        <p className="mt-3 text-sm text-slate-200/80">
          We couldn&apos;t load the available tiers right now. Refresh the page or
          check back in a few minutes.
        </p>
      </div>
    );
  }

  const toggleShowLoginDialog = () => {
    dispatch(showLoginDialogBox());
  };

  const handleSelectPlanButtonClick = (
    cardData: CHALLENGES_CARD_DATA_INTERFACE,
  ) => {
    if (!isLoggedIn) {
      toggleShowLoginDialog();
      return;
    }

    setChallengePurchaseKey(cardData);
    setShowPurchaseChallengeDialog(true);
    setTransactionID("");
  };

  const handlePurchaseChallenge = async () => {
    if (!challengesPurchaseData) return;

    try {
      await buyChallenge({
        challengeId: challengesPurchaseData.id,
        transactionId,
        amount: challengesPurchaseData.challengeCost,
        notes: "Offline payment pending admin approval",
      }).unwrap();

      toast.success("Challenge bought successfully");
      setShowPurchaseChallengeDialog(false);
      setTransactionID("");
    } catch {
      toast.error("The purchase couldn't be completed");
    }
  };

  return (
    <div className="space-y-6">
      {showPurchaseChallengeDialog && challengesPurchaseData && (
        <CustomDialog
          showDialog={showPurchaseChallengeDialog}
          mainHeader={challengesPurchaseData.name}
          onCloseFn={() => setShowPurchaseChallengeDialog(false)}
        >
          <div className="space-y-6 text-white">
            <div className="space-y-2">
              <h2 className="text-xl font-semibold text-emerald-300">
                Investment Summary
              </h2>
              <p className="text-sm text-slate-200/80">
                Complete the payment and share your transaction ID to activate
                the challenge instantly.
              </p>
            </div>

            <div className="grid gap-4 rounded-2xl border border-white/10 bg-white/5 p-5 text-sm text-slate-200/90 backdrop-blur-sm sm:grid-cols-2">
              <InfoRow
                label="You'll pay"
                value={`₹${challengesPurchaseData.challengeCost.toLocaleString(
                  "en-IN",
                )}`}
              />
              <InfoRow
                label="Account size"
                value={`₹${challengesPurchaseData.accountSize.toLocaleString(
                  "en-IN",
                )}`}
              />
              <InfoRow
                label="Phase 1 target"
                value={`${challengesPurchaseData.phase1Target}%`}
              />
              <InfoRow
                label="Phase 2 target"
                value={`${challengesPurchaseData.phase2Target}%`}
              />
            </div>

            <div className="space-y-4">
              <div className="space-y-2">
                <h3 className="text-lg font-semibold text-white">
                  Payment Details
                </h3>
                <p className="text-sm text-slate-200/80">
                  Complete the payment using the details below and share the
                  transaction reference once done.
                </p>
              </div>

              <div className="space-y-3 rounded-2xl border border-white/10 bg-white/5 p-5 backdrop-blur-sm">
                <div className="space-y-2">
                  <h4 className="text-sm font-semibold text-emerald-300">
                    UPI
                  </h4>
                  <p className="text-sm text-white">8368570384@ybl</p>
                </div>

                <div className="h-px bg-white/10" />

                <div className="space-y-2">
                  <h4 className="text-sm font-semibold text-emerald-300">
                    Bank Details
                  </h4>
                  <div className="space-y-1 text-sm text-white">
                    <p>
                      <span className="text-slate-200/80">Account Number: </span>
                      3945119011
                    </p>
                    <p>
                      <span className="text-slate-200/80">IFSC: </span>
                      KKBK0004590
                    </p>
                    <p>
                      <span className="text-slate-200/80">Name: </span>
                      NIKHIL ANAND
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <Input
              value={transactionId}
              onChange={(event: ChangeEvent<HTMLInputElement>) =>
                setTransactionID(event.target.value)
              }
              className="w-full rounded-xl border border-white/10 bg-white/5 p-3 text-sm text-white placeholder:text-slate-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
              placeholder="Enter transaction ID"
            />

            <Button
              onClick={handlePurchaseChallenge}
              className="w-full rounded-xl bg-emerald-400 px-5 py-3 text-sm font-semibold text-slate-900 transition hover:bg-emerald-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 disabled:cursor-not-allowed disabled:opacity-70"
              disabled={buyingChallenge || transactionId.trim().length === 0}
            >
              {buyingChallenge ? "Processing..." : "Submit reference"}
            </Button>
          </div>
        </CustomDialog>
      )}

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {challenges.map((cardData: CHALLENGES_CARD_DATA_INTERFACE) => (
          <ChallengeCard
            key={cardData.id}
            cardData={cardData}
            loading={buyingChallenge}
            onSelect={handleSelectPlanButtonClick}
          />
        ))}
      </div>
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4 text-sm text-slate-200/80">
      <span>{label}</span>
      <span className="font-semibold text-emerald-300">{value}</span>
    </div>
  );
}

function ChallengeCard({
  cardData,
  onSelect,
  loading,
}: {
  cardData: CHALLENGES_CARD_DATA_INTERFACE;
  onSelect: (card: CHALLENGES_CARD_DATA_INTERFACE) => void;
  loading: boolean;
}) {
  const {
    accountSize,
    dailyDrawdown,
    name,
    maxDrawdown,
    phase1Target,
    phase2Target,
    challengeCost,
    description,
  } = cardData;

  return (
    <div className="group relative flex h-full flex-col gap-6 overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-white/10 via-white/5 to-white/10 p-6 text-white shadow-lg transition duration-200 hover:border-emerald-300/80 hover:bg-white/10 hover:shadow-emerald-500/20">
      <div className="space-y-2">
        <h2 className="text-lg font-semibold text-emerald-200">{name}</h2>
        {description && (
          <p className="text-sm text-slate-200/80">{description}</p>
        )}
      </div>

      <p className="text-4xl font-bold text-emerald-300">
        ₹{challengeCost.toLocaleString("en-IN")}
      </p>

      <div className="space-y-3 text-sm text-slate-200/80">
        <InfoRow
          label="Account size"
          value={`₹${accountSize.toLocaleString("en-IN")}`}
        />
        <InfoRow label="Phase 1 target" value={`${phase1Target}%`} />
        <InfoRow label="Phase 2 target" value={`${phase2Target}%`} />
        <InfoRow label="Daily drawdown" value={`${dailyDrawdown}%`} />
        <InfoRow label="Max drawdown" value={`${maxDrawdown}%`} />
      </div>

      <button
        onClick={() => onSelect(cardData)}
        className={`inline-flex items-center justify-center rounded-xl bg-emerald-400 px-5 py-3 text-sm font-semibold text-slate-900 transition hover:bg-emerald-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 ${
          loading ? "animate-pulse" : ""
        }`}
      >
        {loading ? "Processing..." : "Select plan"}
      </button>
    </div>
  );
}
