import { useEffect, useMemo, useState } from "react";
import { useGetMarketStatusQuery } from "@/app/store/apis/user/marketDataApi";
import { toast } from "react-toastify";

interface MarketStatusHook {
  isMarketOpen: boolean;
  isLoading: boolean;
  checkAndNotify: () => boolean;
}

export const useMarketStatus = (options?: {
  showToastOnClosed?: boolean;
  toastMessage?: string;
}): MarketStatusHook => {
  const { data, isLoading } = useGetMarketStatusQuery(undefined, {
    // Poll every 5 minutes to keep status updated
    pollingInterval: 5 * 60 * 1000,
    refetchOnMountOrArgChange: true,
  });

  const [hasShownToast, setHasShownToast] = useState(false);

  // Check if experimental market data mode is enabled
  const isExperimentalMode = useMemo(() => {
    const experimentalValue = process.env.NEXT_PUBLIC_EXPERIMENTAL_MARKET_DATA;
    return experimentalValue === 'true' || experimentalValue === '1';
  }, []);

  // Loop through all markets and check if ANY market is open
  // Market is considered open if at least one exchange is open
  // OR if EXPERIMENTAL_MARKET_DATA is enabled
  const isMarketOpen = useMemo(() => {
    // If experimental mode is enabled, always return true
    if (isExperimentalMode) {
      return true;
    }

    if (!data?.data || !Array.isArray(data.data)) {
      return true; // Default to true to avoid blocking on error
    }

    // Check if any market in the array is open
    return data.data.some((market) => market.isOpen === true);
  }, [data?.data, isExperimentalMode]);
  useEffect(() => {
    if (
      !isLoading &&
      !isMarketOpen &&
      options?.showToastOnClosed &&
      !hasShownToast
    ) {
      const message =
        options.toastMessage ||
        "Market is currently closed. You can view your portfolio but cannot trade.";
      toast.error(message, {
        position: "top-center",
        autoClose: 5000,
      });
      setHasShownToast(true);
    }
  }, [isMarketOpen, isLoading, options, hasShownToast]);

  const checkAndNotify = (): boolean => {
    if (!isMarketOpen) {
      const message =
        options?.toastMessage ||
        "Market is currently closed. Trading is not available.";
      toast.error(message, {
        position: "top-center",
        autoClose: 5000,
      });
      return false;
    }
    return true;
  };
  return {
    isMarketOpen,
    isLoading,
    checkAndNotify,
  };
};

