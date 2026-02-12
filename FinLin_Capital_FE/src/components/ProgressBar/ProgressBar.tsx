import React from "react";

type ProgressBarType = {
  maxLossAllowed: number;
  targetAchieved: number;
  target: number;
  drawdownToday: number;
  maxDailyDrawdown: number;
  targetRemaining: number | null;
  totalLoss: number;
};

const ProgressBar = ({ targetAchieved, target, maxLossAllowed, targetRemaining, drawdownToday, totalLoss, maxDailyDrawdown }: ProgressBarType) => {
  // Calculate percentage: (achieved / target) * 100
  // Ensure it doesn't exceed 100% and is at least 0%
  const targetPercentage = target > 0 
    ? Math.min(100, Math.max(0, (targetAchieved / target) * 100))
    : 0;

  // Safe values with fallbacks
  const safeTargetRemaining = targetRemaining ?? 0;
  const safeMaxLossAllowed = maxLossAllowed ?? 0;
  const safeTotalLoss = totalLoss ?? 0;
  const safeMaxDailyDrawdown = maxDailyDrawdown ?? 0;
  const safeDrawdownToday = drawdownToday ?? 0;

  console.log("📊 Progress Bar Calculation:", {
    targetAchieved,
    target,
    targetRemaining: safeTargetRemaining,
    calculatedPercentage: targetPercentage.toFixed(2) + "%"
  });

  return (
    <div className="w-full px-5 mx-auto mt-10">
      <div className="flex justify-between items-center mb-2 text-sm font-medium text-gray-700">
        <span className="text-gray-600 text-xl font-semibold">
          Portfolio Progress
        </span>
        <span id="profit-text" className="font-semibold  text-sm">
          <span>To Achieve:</span>{" "}
          <span className="text-green-600"> +₹{safeTargetRemaining.toLocaleString()}</span>
        </span>
      </div>

      <div className="relative w-full h-6 bg-gray-200 rounded-full overflow-hidden shadow-inner">
        <div
          id="progress-bar"
          className="absolute top-0 left-0 h-full bg-brand-100 rounded-full transition-all duration-700 ease-out"
          style={{ width: `${targetPercentage}%` }}
        ></div>
        <div className="absolute inset-0 flex items-center justify-center text-sm  text-green-400 font-bold">
          {targetPercentage.toFixed(2)}%
        </div>
      </div>
      <div className="flex justify-around  text-gray-400 my-7">
        <div className="flex flex-col items-center justify-center">
          Max Loss Allowed:
          <p className="text-red-600 ps-1">
            ₹{safeMaxLossAllowed.toLocaleString()}
          </p>
        </div>
        <div className="flex flex-col items-center justify-center">
          Total Loss:
          <p className="text-red-600 ps-1">
            ₹{safeTotalLoss.toLocaleString()}
          </p>
        </div>
        <div className="flex flex-col items-center justify-center">
          Max Daily Drawdown:
          <p className="text-red-600 ps-1">
            ₹{safeMaxDailyDrawdown.toLocaleString()}
          </p>
        </div>
        <div className="flex flex-col items-center justify-center">
          Drawdown Today:{" "}
          <p className="text-red-600 ps-1">
            ₹{safeDrawdownToday.toLocaleString()}
          </p>
        </div>
      </div>
      <p className="text-brand-100 font-bold">
        Target: ₹{target.toLocaleString()}
      </p>
    </div>
  );
};

export default ProgressBar;
