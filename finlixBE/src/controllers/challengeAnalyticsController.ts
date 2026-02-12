import { Response, NextFunction } from "express";
import { CustomRequest } from "../types";
import { ResponseHandler } from "../utils/response";
import { challengeAnalyticsService } from "../services/ChallengeAnalyticsService";
import { AppError } from "../middleware/errorHandler";
import { ChallengeParticipation } from "../models";
import mongoose from "mongoose";

export class ChallengeAnalyticsController {
  public static async getMyChallenges(
    req: CustomRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      if (!req.user?._id) {
        throw new AppError("User not authenticated", 401);
      }

      const { status = "all" } = req.query;
await ChallengeParticipation.updateMany(
  {
    userId: new mongoose.Types.ObjectId(req.user?._id.toString()),
    status: "active",
    initialBalance: { $exists: true, $ne: null },
  },
  [
    {
      $set: {
        // 1) Should close? (loss rule)
        _shouldClose: {
          $or: [
            { $gte: ["$totalLoss", { $multiply: ["$initialBalance", 0.06] }] },
            {
              $gte: ["$drawdownToday", { $multiply: ["$initialBalance", 0.03] }],
            },
          ],
        },

        // 2) Compute new phase (profit rule)
        _nextPhase: {
          $switch: {
            branches: [
              {
                // phaseOne -> phaseTwo (10% profit)
                case: {
                  $and: [
                    { $eq: ["$currentPhase", "phase1"] },
                    {
                      $gte: [
                        "$phase1Profit",
                        { $multiply: ["$initialBalance", 0.1] },
                      ],
                    },
                  ],
                },
                then: "phase2",
              },
              {
                // phaseTwo -> phaseThree (8% profit)
                case: {
                  $and: [
                    { $eq: ["$currentPhase", "phase2"] },
                    {
                      $gte: [
                        "$phase2Profit",
                        { $multiply: ["$initialBalance", 0.08] },
                      ],
                    },
                  ],
                },
                then: "phase3",
              },
            ],
            default: "$currentPhase",
          },
        },
      },
    },

    {
      $set: {
        // If should close => close it
        status: {
          $cond: ["$_shouldClose", "closed", "$status"],
        },

        isActive: {
          $cond: ["$_shouldClose", false, "$isActive"],
        },

        // Only upgrade phase if NOT closing
        currentPhase: {
          $cond: ["$_shouldClose", "$currentPhase", "$_nextPhase"],
        },
      },
    },

    // cleanup temporary fields
    {
      $unset: ["_shouldClose", "_nextPhase"],
    },
  ]
);

      
      const summary = await challengeAnalyticsService.getUserChallengesSummary(
        req.user._id.toString(),
        status as any
      );

      ResponseHandler.success(
        res,
        summary,
        "Challenges retrieved successfully"
      );
    } catch (error) {
      next(error);
    }
  }

  public static async getMyHoldings(
    req: CustomRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      if (!req.user?._id) {
        throw new AppError("User not authenticated", 401);
      }

      const { challengeParticipationId } = req.query;
      const holdings = await challengeAnalyticsService.getUserHoldings(
        req.user._id.toString(),
        challengeParticipationId as string | undefined
      );

      ResponseHandler.success(res, holdings, "Holdings retrieved successfully");
    } catch (error) {
      next(error);
    }
  }

  public static async getMyHoldingsByChallenge(
    req: CustomRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      if (!req.user?._id) {
        throw new AppError("User not authenticated", 401);
      }

      const { challengeId } = req.params;
      const holdings = await challengeAnalyticsService.getUserHoldings(
        req.user._id.toString(),
        challengeId
      );

      ResponseHandler.success(res, holdings, "Holdings retrieved successfully");
    } catch (error) {
      next(error);
    }
  }
}
