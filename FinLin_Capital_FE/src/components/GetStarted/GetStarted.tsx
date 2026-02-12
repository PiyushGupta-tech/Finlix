import { showChallengesDialog } from "@/app/store/slices/user/tradeSlice";
import { setActiveChallenge } from "@/app/store/slices/user/activeChallengeSlice";
import type { RootState } from "@/app/store/store";
import { useDispatch, useSelector } from "react-redux";
import CustomDialog from "../CustomDialog/CustomDialog";
import { PlayIcon } from "@heroicons/react/20/solid";
import { useRouter } from "next/navigation";
import { showLoginDialogBox } from "@/app/store/slices/user/authSlice";
import { useGetUserDashboardCardsDataQuery } from "@/app/store/apis/user/userDashboard";
import type { ChallengesInterfaces } from "../UserDashboard/Challenge/Challenge.Data";

const GetStarted: React.FC = () => {
  const router = useRouter();
  const dispatch = useDispatch();

  const isLoggedIn = useSelector(
    (state: RootState) => state.auth.isAuthenticated
  );
  const challengesDialogShow = useSelector(
    (state: RootState) => state.tradeReducer.showChallengesDialog
  );

  const toggleShowLoginDialog = () => dispatch(showLoginDialogBox());
  const toggleShowChallengesDialog = () => dispatch(showChallengesDialog());

  // If your query returns { data: { challenges: [...] } } adjust typing accordingly.
  const { isLoading, data } = useGetUserDashboardCardsDataQuery(
    undefined,
    { skip: !isLoggedIn }
  );

  // Ensure TypeScript sees challenges as an array of ChallengesInterface
  const challenges: ChallengesInterfaces[] = data?.challenges ?? [];

  const handleButtonClick = async (challenge: ChallengesInterfaces) => {
    // simple guard — router.push expects a string
    if (!challenge.uuid) return;

    // Save challenge data including trading history to Redux
    console.log("💾 Saving challenge to Redux:", challenge.uuid);
    console.log("📊 Trading history entries:", challenge.tradingHistory?.length || 0);
    
    // Transform trading history from frontend format to backend format
    const transformedTradingHistory = challenge.tradingHistory?.map((entry) => ({
      stockSymbol: entry.name ?? "UNKNOWN", // Map 'name' to 'stockSymbol', provide default
      stockName: entry.name ?? "", // Use name for stockName as well, provide default
      boughtOn: typeof entry.boughtOn === 'string' ? entry.boughtOn : entry.boughtOn.toISOString(),
      soldOn: entry.soldOn ? (typeof entry.soldOn === 'string' ? entry.soldOn : entry.soldOn.toISOString()) : null,
      totalPL: entry.totalPL,
      totalPLPercentage: entry.totalPLPercentage,
      marketType: entry.marketType,
    })) ?? [];
    
    dispatch(
      setActiveChallenge({
        id: challenge.uuid,
        uuid: challenge.uuid,
        challengeId: challenge.uuid,
        userId: "", // Will be populated by backend
        phase: challenge.phase,
        status: "active",
        currentBalance: challenge.currentBalance,
        initialBalance: challenge.currentBalance,
        totalPL: challenge.totalPL,
        totalPLPercentage: 0,
        totalTrades: challenge.totalTrades,
        winRate: challenge.winRate,
        target: challenge.target,
        targetAchieved: challenge.targetAchieved,
        targetRemaining: challenge.targetRemaining,
        maxLossAllowed: challenge.maxLossAllowed,
        totalLoss: challenge.totalLoss,
        maxDailyDrawdown: challenge.maxDailyDrawdown,
        drawdownToday: challenge.drawdownToday,
        active: challenge.active,
        tradingHistory: transformedTradingHistory, // Use transformed history
      })
    );

    router.push(`/user/trade/${challenge.uuid}`);
    toggleShowChallengesDialog();
  };

  // UI
  return isLoggedIn ? (
    <>
      <div onClick={toggleShowChallengesDialog} className="cursor-pointer">
        Start Trading
      </div>

      <CustomDialog
        mainHeader="Select the challenge"
        showDialog={challengesDialogShow}
        onCloseFn={toggleShowChallengesDialog}
      >
        {isLoading ? (
          <div>Loading...</div>
        ) : (
          challenges.map((challenge) => {
            return (
              <div
                key={challenge.uuid}
                className="flex items-center justify-between rounded-lg p-4 bg-white/15 shadow-sm"
              >
                <span className="text-white font-bold text-sm">{challenge.name}</span>

                <PlayIcon
                  className="w-7 h-7 text-brand-100 cursor-pointer"
                  onClick={() => {
                    handleButtonClick(challenge);
                  }}
                />
              </div>
            );
          })
        )}
      </CustomDialog>
    </>
  ) : (
    <div onClick={toggleShowLoginDialog} className="cursor-pointer">
      Start Trading
    </div>
  );
};

export default GetStarted;
