"use client";

import { useState, useCallback } from "react";
import { Button, Input } from "@headlessui/react";
import { useDispatch } from "react-redux";
import { toast } from "react-toastify";

import CustomDialog from "@/components/CustomDialog/CustomDialog";
import { setClientCode } from "@/app/store/slices/user/angelOneCredentialsSlice";
import type { AppDispatch } from "@/app/store/store";

type AngelOneAuthDialogProps = {
  showDialog: boolean;
  onClose: () => void;
  onSkip?: () => void;
};

export default function AngelOneAuthDialog({
  showDialog,
  onClose,
  onSkip,
}: AngelOneAuthDialogProps) {
  const dispatch = useDispatch<AppDispatch>();

  const [localClientCode, setLocalClientCode] = useState<string>("");

  const handleClientCodeConnect = useCallback(() => {
    if (!localClientCode.trim()) {
      toast.error("Please enter a valid Client Code");
      return;
    }

    console.log("💾 Saving Client Code to Redux:", localClientCode.trim());
    dispatch(setClientCode(localClientCode.trim()));

    // Get API key from environment variable
    const apiKey = process.env.NEXT_PUBLIC_ANGEL_ONE_API_KEY;

    if (!apiKey) {
      toast.error("API Key not configured. Please contact support.");
      console.error("❌ NEXT_PUBLIC_ANGEL_ONE_API_KEY not found in environment variables");
      return;
    }

    console.log("🔑 Using API Key from environment variables");
    
    toast.success("Client Code saved - Redirecting to Angel One...");

    // Navigate to SmartAPI authentication in same tab
    const smartApiUrl = `https://smartapi.angelbroking.com/publisher-login?api_key=${encodeURIComponent(apiKey)}`;

    console.log("🔐 Opening SmartAPI authentication...");
    console.log("🌐 Current origin:", window.location.origin);

    // Small delay to show toast before redirect
    setTimeout(() => {
      window.location.href = smartApiUrl;
    }, 500);
  }, [localClientCode, dispatch]);

  const handleSkip = useCallback(() => {
    if (onSkip) {
      onSkip();
    }
    onClose();
  }, [onSkip, onClose]);

  return (
    <CustomDialog
      showDialog={showDialog}
      mainHeader="Angel One Authentication Required"
      onCloseFn={onClose}
    >
      <div className="space-y-6">
        <div className="rounded-2xl border border-amber-400/30 bg-amber-400/10 p-4">
          <div className="flex items-start gap-3">
            <div className="h-6 w-6 shrink-0 rounded-full bg-amber-400/20 flex items-center justify-center">
              <span className="text-amber-400 text-sm font-bold">!</span>
            </div>
            <div>
              <h4 className="text-sm font-semibold text-amber-200">
                Authentication Expired
              </h4>
              <p className="mt-1 text-xs text-amber-300/80">
                Your Angel One authentication has expired. Please re-authenticate to continue trading.
                You will be authenticated for the next 24 hours.
              </p>
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <h3 className="text-lg font-semibold text-white">
              Enter Your Client Code
            </h3>
            <p className="text-sm text-slate-300/80 mt-1">
              Enter your Angel One Client Code to authenticate with SmartAPI.
            </p>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-semibold uppercase tracking-[0.3em] text-emerald-300/70">
              Client Code
            </label>
            <Input
              className="w-full rounded-xl border border-white/10 bg-slate-900/60 px-4 py-3 text-sm text-white placeholder:text-slate-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
              placeholder="Enter your Client Code (e.g., A12345)"
              value={localClientCode}
              onChange={(event) => setLocalClientCode(event.target.value)}
              autoFocus
            />
          </div>

          <div className="rounded-2xl border border-blue-400/30 bg-blue-400/10 p-3">
            <p className="text-xs text-blue-300">
              <strong>Note:</strong> After clicking &quot;Connect&quot;, you will be redirected to Angel One SmartAPI for authentication. 
              You will be automatically redirected back to this page after successful authentication.
            </p>
          </div>
        </div>

        <div className="flex justify-end gap-3">
          <Button
            type="button"
            onClick={handleSkip}
            className="rounded-xl border border-white/30 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
          >
            Skip for Now
          </Button>
          <Button
            type="button"
            onClick={handleClientCodeConnect}
            disabled={!localClientCode.trim()}
            className="rounded-xl bg-emerald-400 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-emerald-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Connect & Authenticate
          </Button>
        </div>

        <div className="rounded-2xl border border-white/10 bg-slate-900/60 p-4">
          <h4 className="text-xs font-semibold uppercase tracking-[0.3em] text-slate-300/70 mb-2">
            Where to Find Your Client Code
          </h4>
          <ul className="space-y-2 text-xs text-slate-300/80">
            <li className="flex items-start gap-2">
              <span className="text-emerald-400 mt-0.5">•</span>
              <span>
                Found in your Angel One account settings or welcome email
              </span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-emerald-400 mt-0.5">•</span>
              <span>
                Usually starts with a letter followed by numbers (e.g., A12345)
              </span>
            </li>
          </ul>
        </div>
      </div>
    </CustomDialog>
  );
}

