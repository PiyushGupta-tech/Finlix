import { Request, Response, NextFunction } from "express";
import { tradingService } from "../services/TradingService";
import { ResponseHandler } from "../utils/response";
import { CustomRequest } from "../types";
import { AppError } from "../middleware/errorHandler";
import { orderSchemas } from "../schemas/orderSchemas";
import { getWatchEntriesByUserId, getWatchEntriesByToken } from "../services/stockWatchStorage";
import { StockToWatchForLimit } from "../models/StockToWatchForLimit";

export class OrderController {
  /**
   * Get order by ID
   * GET /api/v1/orders/:orderId
   */
  public static async getOrderById(
    req: CustomRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      if (!req.user?._id) {
        throw new AppError("User not authenticated", 401);
      }

      const { orderId } = req.params;
      const order = await tradingService.getOrderById(
        req.user._id.toString(),
        orderId
      );

      ResponseHandler.success(res, order, "Order retrieved successfully");
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get order history
   * GET /api/v1/orders/history
   */
  public static async getOrderHistory(
    req: CustomRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      if (!req.user?._id) {
        throw new AppError("User not authenticated", 401);
      }

      const {
        challengeParticipationId,
        page,
        limit,
        status,
        side,
        startDate,
        endDate,
      } = req.query;

      if (!challengeParticipationId) {
        throw new AppError("challengeParticipationId is required", 400);
      }

      const filters: any = {
        page: page ? parseInt(page as string) : undefined,
        limit: limit ? parseInt(limit as string) : undefined,
        status: status as string | undefined,
        side: side as string | undefined,
        startDate: startDate ? new Date(startDate as string) : undefined,
        endDate: endDate ? new Date(endDate as string) : undefined,
      };

      const result = await tradingService.getOrderHistory(
        req.user._id.toString(),
        challengeParticipationId as string,
        filters
      );

      ResponseHandler.success(
        res,
        result,
        "Order history retrieved successfully"
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get pending orders
   * GET /api/v1/orders/pending
   */
  public static async getPendingOrders(
    req: CustomRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      if (!req.user?._id) {
        throw new AppError("User not authenticated", 401);
      }

      const { challengeParticipationId } = req.query;

      if (!challengeParticipationId) {
        throw new AppError("challengeParticipationId is required", 400);
      }

      const orders = await tradingService.getPendingOrders(
        req.user._id.toString(),
        challengeParticipationId as string
      );

      ResponseHandler.success(
        res,
        { orders },
        "Pending orders retrieved successfully"
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get executed orders
   * GET /api/v1/orders/executed
   */
  public static async getExecutedOrders(
    req: CustomRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      if (!req.user?._id) {
        throw new AppError("User not authenticated", 401);
      }

      const { challengeParticipationId, page, limit } = req.query;

      if (!challengeParticipationId) {
        throw new AppError("challengeParticipationId is required", 400);
      }

      const filters = {
        page: page ? parseInt(page as string) : undefined,
        limit: limit ? parseInt(limit as string) : undefined,
      };

      const result = await tradingService.getExecutedOrders(
        req.user._id.toString(),
        challengeParticipationId as string,
        filters
      );

      ResponseHandler.success(
        res,
        result,
        "Executed orders retrieved successfully"
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * Modify order
   * PATCH /api/v1/orders/:orderId/modify
   */
  public static async modifyOrder(
    req: CustomRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      if (!req.user?._id) {
        throw new AppError("User not authenticated", 401);
      }

      const { orderId } = req.params;
      const { quantity, limitPrice, stopLoss, target } = req.body;

      const payload: any = {};
      if (quantity !== undefined) payload.quantity = quantity;
      if (limitPrice !== undefined) payload.limitPrice = limitPrice;
      if (stopLoss !== undefined) payload.stopLoss = stopLoss;
      if (target !== undefined) payload.target = target;

      const order = await tradingService.modifyOrder(
        req.user._id.toString(),
        orderId,
        payload
      );

      ResponseHandler.success(res, order, "Order modified successfully");
    } catch (error) {
      next(error);
    }
  }

  /**
   * Cancel order
   * PATCH /api/v1/orders/:orderId/cancel
   */
  public static async cancelOrder(
    req: CustomRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      if (!req.user?._id) {
        throw new AppError("User not authenticated", 401);
      }

      const { orderId } = req.params;
      const { reason } = req.body || {};

      const order = await tradingService.cancelOrder(
        req.user._id.toString(),
        orderId,
        { reason }
      );

      ResponseHandler.success(res, order, "Order cancelled successfully");
    } catch (error) {
      next(error);
    }
  }

  /**
   * Place order
   * POST /api/v1/orders/place
   */
  public static async placeOrder(
    req: CustomRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      if (!req.user?._id) {
        throw new AppError("User not authenticated", 401);
      }

      console.log("req.bodyreq.bodyreq.body", req.body);
      const result = await tradingService.executeTrade(
        req.user._id.toString(),
        req.body
      );

      ResponseHandler.success(res, result, "Order placed successfully", 201);
    } catch (error) {
      next(error);
    }
  }

  /**
   * Create equity order with execution type
   * POST /api/v1/orders/equity/:executionType?orderType=Market&side=Buy
   */
  public static async createEquityOrder(
    req: CustomRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      if (!req.user?._id) {
        throw new AppError("User not authenticated", 401);
      }

      const { executionType } = req.params;
      const { orderType, side } = req.query;

      // Validate execution type
      if (executionType !== "BNSL" && executionType !== "SNBL") {
        throw new AppError("Invalid execution type. Must be BNSL or SNBL", 400);
      }

      // Validate query parameters
      if (orderType !== "Market" && orderType !== "Limit") {
        throw new AppError("Invalid orderType. Must be Market or Limit", 400);
      }

      if (side !== "Buy" && side !== "Sell") {
        throw new AppError("Invalid side. Must be Buy or Sell", 400);
      }

      // Check if limitPrice is provided
      const hasLimitPrice = req.body.limitPrice !== undefined && req.body.limitPrice !== null && req.body.limitPrice > 0;

      // CRITICAL: Check if this is executing an existing limit order (prevents infinite loop)
      // If isExecutingLimitOrder is true, skip creating watch entry and execute directly
      const isExecutingLimitOrder = req.body.isExecutingLimitOrder === true;
      
      // Debug log to verify isExecutingLimitOrder is received (Equity orders)
      if (hasLimitPrice) {
        console.log("🔍 Equity Limit order request received:", {
          hasLimitPrice,
          isExecutingLimitOrder,
          isExecutingLimitOrderValue: req.body.isExecutingLimitOrder,
          isExecutingLimitOrderType: typeof req.body.isExecutingLimitOrder,
          stockSymbol: req.body.stockSymbol,
          limitPrice: req.body.limitPrice,
          side,
          executionType,
        });
      }

      if (hasLimitPrice && !isExecutingLimitOrder) {
        // Create watch entry for limitPrice (order will be executed when price matches)
        // Validate body based on side and execution type
        if (
          (side === "Buy" && executionType === ("BNSL" as const)) ||
          (side === "Sell" && executionType === ("SNBL" as const))
        ) {
          const { error } = orderSchemas.equityBuyBNSL.validate(req.body, { abortEarly: false });
          if (error) {
            const errorMessage = error.details.map(detail => detail.message).join(', ');
            throw new AppError(errorMessage || 'Validation failed', 400);
          }
        } else if (side === "Buy" && executionType === ("SNBL" as const)) {
          const { error } = orderSchemas.equityBuySNBL.validate(req.body);
          if (error) {
            throw new AppError(error.details[0].message, 400);
          }
        } else if (side === "Sell" && executionType === ("BNSL" as const)) {
          const { error } = orderSchemas.equitySellBNSL.validate(req.body);
          if (error) {
            throw new AppError(error.details[0].message, 400);
          }
        } else if (side === "Sell" && executionType === ("SNBL" as const)) {
          const { error } = orderSchemas.equitySellSNBL.validate(req.body);
          if (error) {
            throw new AppError(error.details[0].message, 400);
          }
        }

        const result = await tradingService.createLimitPriceWatchEntry(
          req.user._id.toString(),
          {
            challengeId: req.body.challengeId,
            marketType: "Equity",
            stockSymbol: req.body.stockSymbol,
            quantity: req.body.quantity,
            limitPrice: req.body.limitPrice,
            executionType: executionType as "BNSL" | "SNBL",
            side: side as "Buy" | "Sell",
            token: req.body.token,
            authToken: req.body.authToken,
            refreshToken: req.body.refreshToken,
            clientCode: req.body.clientCode,
            feedToken: req.body.feedToken,
            target: req.body.target,
            stopLoss: req.body.stopLoss,
          }
        );
        ResponseHandler.success(
          res,
          result,
          "Limit price watch entry created successfully",
          201
        );
      } else if (orderType === "Market" || (hasLimitPrice && isExecutingLimitOrder)) {
        // Execute order immediately (Market order OR executing existing limit order)
        // When isExecutingLimitOrder is true, we're executing a matched limit order, not creating a new one
        
        // Check if target or stopLoss is present (but limitPrice is NOT present)
        const hasTarget = req.body.target !== undefined && req.body.target !== null && req.body.target > 0;
        const hasStopLoss = req.body.stopLoss !== undefined && req.body.stopLoss !== null && req.body.stopLoss > 0;
        const shouldCreateTargetStopLossWatch = !hasLimitPrice && (hasTarget || hasStopLoss);

        // Validate body based on side and execution type
        if (
          (side === "Buy" && executionType === ("BNSL" as const)) ||
          (side === "Sell" && executionType === ("SNBL" as const))
        ) {
          const { error } = orderSchemas.equityBuyBNSL.validate(req.body, { abortEarly: false });
          if (error) {
            const errorMessage = error.details.map(detail => detail.message).join(', ');
            throw new AppError(errorMessage || 'Validation failed', 400);
          }
        } else if (side === "Buy" && executionType === ("SNBL" as const)) {
          const { error } = orderSchemas.equityBuySNBL.validate(req.body);
          if (error) {
            throw new AppError(error.details[0].message, 400);
          }
        } else if (side === "Sell" && executionType === ("BNSL" as const)) {
          const { error } = orderSchemas.equitySellBNSL.validate(req.body);
          if (error) {
            throw new AppError(error.details[0].message, 400);
          }
        } else if (side === "Sell" && executionType === ("SNBL" as const)) {
          const { error } = orderSchemas.equitySellSNBL.validate(req.body);
          if (error) {
            throw new AppError(error.details[0].message, 400);
          }
        }

        const result = await tradingService.executeEquityOrderBNSL(
          req.user._id.toString(),
          side as "Buy" | "Sell",
          req.body,
          executionType
        );

        // If target or stopLoss is present (and limitPrice is NOT), create watch entry
        if (shouldCreateTargetStopLossWatch) {
          const entryPrice = req.body.boughtAtPrice || req.body.soldAtPrice || req.body.entryPrice;

          if (!entryPrice) {
            console.warn('⚠️ Cannot create target/stopLoss watch entry: entryPrice not found in request');
          } else if (!req.body.token) {
            console.warn('⚠️ Cannot create target/stopLoss watch entry: token not provided');
          } else {
            try {
              await tradingService.createTargetStopLossWatchEntry(
                req.user._id.toString(),
                {
                  challengeId: req.body.challengeId,
                  challengeParticipationId: req.body.challengeParticipationId,
                  marketType: "Equity",
                  stockSymbol: req.body.stockSymbol,
                  quantity: req.body.quantity,
                  entryPrice: entryPrice,
                  executionType: executionType as "BNSL" | "SNBL",
                  side: side as "Buy" | "Sell",
                  token: req.body.token,
                  authToken: req.body.authToken,
                  refreshToken: req.body.refreshToken,
                  clientCode: req.body.clientCode,
                  feedToken: req.body.feedToken,
                  target: req.body.target,
                  stopLoss: req.body.stopLoss,
                }
              );
            } catch (error: any) {
              console.error('❌ Failed to create target/stopLoss watch entry:', error.message);
              // Don't fail the request if watch entry creation fails
            }
          }
        }

        ResponseHandler.success(
          res,
          result,
          "Equity order executed successfully",
          201
        );
      } else {
        throw new AppError(
          "This combination of orderType and executionType is not yet supported",
          400
        );
      }
    } catch (error) {
      next(error);
    }
  }
public static async createFuturesOrder(
    req: CustomRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      if (!req.user?._id) {
        throw new AppError("User not authenticated", 401);
      }

      const { executionType } = req.params;
      const { orderType, side } = req.query;

      // Validate execution type
      if (executionType !== "BNSL" && executionType !== "SNBL") {
        throw new AppError("Invalid execution type. Must be BNSL or SNBL", 400);
      }

      // Validate query parameters
      if (orderType !== "Market" && orderType !== "Limit") {
        throw new AppError("Invalid orderType. Must be Market or Limit", 400);
      }

      if (side !== "Buy" && side !== "Sell") {
        throw new AppError("Invalid side. Must be Buy or Sell", 400);
      }

      // Check if limitPrice is provided
      const hasLimitPrice = req.body.limitPrice !== undefined && req.body.limitPrice !== null && req.body.limitPrice > 0;

      // CRITICAL: Check if this is executing an existing limit order (prevents infinite loop)
      // If isExecutingLimitOrder is true, skip creating watch entry and execute directly
      const isExecutingLimitOrder = req.body.isExecutingLimitOrder === true;

      if (hasLimitPrice && !isExecutingLimitOrder) {
        // Create watch entry for limitPrice (order will be executed when price matches)
        // Validate body based on side and execution type
        if (
          (side === "Buy" && executionType === ("BNSL" as const)) ||
          (side === "Sell" && executionType === ("SNBL" as const))
        ) {
          const { error } = orderSchemas.futuresBuyBNSL.validate(req.body);
          if (error) {
            throw new AppError(error.details[0].message, 400);
          }
        } else if (side === "Buy" && executionType === ("SNBL" as const)) {
          const { error } = orderSchemas.futuresBuySNBL.validate(req.body);
          if (error) {
            throw new AppError(error.details[0].message, 400);
          }
        } else if (side === "Sell" && executionType === ("BNSL" as const)) {
          const { error } = orderSchemas.futuresSellBNSL.validate(req.body);
          if (error) {
            throw new AppError(error.details[0].message, 400);
          }
        } else if (side === "Sell" && executionType === ("SNBL" as const)) {
          const { error } = orderSchemas.futuresSellSNBL.validate(req.body);
          if (error) {
            throw new AppError(error.details[0].message, 400);
          }
        }

        const result = await tradingService.createLimitPriceWatchEntry(
          req.user._id.toString(),
          {
            challengeId: req.body.challengeId,
            marketType: "Futures",
            stockSymbol: req.body.stockSymbol,
            quantity: req.body.quantity,
            limitPrice: req.body.limitPrice,
            executionType: executionType as "BNSL" | "SNBL",
            side: side as "Buy" | "Sell",
            token: req.body.token,
            authToken: req.body.authToken,
            refreshToken: req.body.refreshToken,
            clientCode: req.body.clientCode,
            feedToken: req.body.feedToken,
            lotSize: req.body.lotSize,
            expiry: req.body.expiry,
            target: req.body.target,
            stopLoss: req.body.stopLoss,
          }
        );
        ResponseHandler.success(
          res,
          result,
          "Limit price watch entry created successfully",
          201
        );
      } else if (orderType === "Market" || (hasLimitPrice && isExecutingLimitOrder)) {
        // Execute order immediately (Market order OR executing existing limit order)
        // When isExecutingLimitOrder is true, we're executing a matched limit order, not creating a new one
        // Validate body based on side and execution type
        if (
          (side === "Buy" && executionType === ("BNSL" as const)) ||
          (side === "Sell" && executionType === ("SNBL" as const))
        ) {
          const { error } = orderSchemas.futuresBuyBNSL.validate(req.body);
          if (error) {
            throw new AppError(error.details[0].message, 400);
          }
        } else if (side === "Buy" && executionType === ("SNBL" as const)) {
          const { error } = orderSchemas.futuresBuySNBL.validate(req.body);
          if (error) {
            throw new AppError(error.details[0].message, 400);
          }
        } else if (side === "Sell" && executionType === ("BNSL" as const)) {
          const { error } = orderSchemas.futuresSellBNSL.validate(req.body);
          if (error) {
            throw new AppError(error.details[0].message, 400);
          }
        } else if (side === "Sell" && executionType === ("SNBL" as const)) {
          const { error } = orderSchemas.futuresSellSNBL.validate(req.body);
          if (error) {
            throw new AppError(error.details[0].message, 400);
          }
        }

        const result = await tradingService.executeFuturesOrdersBNSLAndSNBL(
          req.user._id.toString(),
          side as "Buy" | "Sell",
          req.body,
          executionType
        );

        // Check if target or stopLoss is present (but limitPrice is NOT present)
        const hasTarget = req.body.target !== undefined && req.body.target !== null && req.body.target > 0;
        const hasStopLoss = req.body.stopLoss !== undefined && req.body.stopLoss !== null && req.body.stopLoss > 0;
        const shouldCreateTargetStopLossWatch = !hasLimitPrice && (hasTarget || hasStopLoss);

        // If target or stopLoss is present (and limitPrice is NOT), create watch entry
        if (shouldCreateTargetStopLossWatch) {
          const entryPrice = req.body.boughtAtPrice || req.body.soldAtPrice || req.body.entryPrice;

          if (!entryPrice) {
            console.warn('⚠️ Cannot create target/stopLoss watch entry: entryPrice not found in request');
          } else if (!req.body.token) {
            console.warn('⚠️ Cannot create target/stopLoss watch entry: token not provided');
          } else {
            try {
              await tradingService.createTargetStopLossWatchEntry(
                req.user._id.toString(),
                {
                  challengeId: req.body.challengeId,
                  challengeParticipationId: req.body.challengeParticipationId,
                  marketType: "Futures",
                  stockSymbol: req.body.stockSymbol,
                  quantity: req.body.quantity,
                  entryPrice: entryPrice,
                  executionType: executionType as "BNSL" | "SNBL",
                  side: side as "Buy" | "Sell",
                  token: req.body.token,
                  authToken: req.body.authToken,
                  refreshToken: req.body.refreshToken,
                  clientCode: req.body.clientCode,
                  feedToken: req.body.feedToken,
                  lotSize: req.body.lotSize,
                  expiry: req.body.expiry,
                  target: req.body.target,
                  stopLoss: req.body.stopLoss,
                }
              );
            } catch (error: any) {
              console.error('❌ Failed to create target/stopLoss watch entry:', error.message);
              // Don't fail the request if watch entry creation fails
            }
          }
        }

        ResponseHandler.success(
          res,
          result,
          "Futures order executed successfully",
          201
        );
      } else {
        throw new AppError(
          "This combination of orderType and executionType is not yet supported",
          400
        );
      }
    } catch (error) {
      next(error);
    }
  }

  /**
   * Create options order with execution type
   * POST /api/v1/orders/options/:executionType?orderType=Market&side=Buy
   */
  public static async createOptionsOrder(
    req: CustomRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      if (!req.user?._id) {
        throw new AppError("User not authenticated", 401);
      }

      const { executionType } = req.params;
      const { orderType, side } = req.query;

      // Validate execution type
      if (executionType !== "BNSL" && executionType !== "SNBL") {
        throw new AppError("Invalid execution type. Must be BNSL or SNBL", 400);
      }

      // Validate query parameters
      if (orderType !== "Market" && orderType !== "Limit") {
        throw new AppError("Invalid orderType. Must be Market or Limit", 400);
      }

      if (side !== "Buy" && side !== "Sell") {
        throw new AppError("Invalid side. Must be Buy or Sell", 400);
      }

      // Check if limitPrice is provided
      const hasLimitPrice = req.body.limitPrice !== undefined && req.body.limitPrice !== null && req.body.limitPrice > 0;

      // CRITICAL: Check if this is executing an existing limit order (prevents infinite loop)
      // If isExecutingLimitOrder is true, skip creating watch entry and execute directly
      const isExecutingLimitOrder = req.body.isExecutingLimitOrder === true;

      if (hasLimitPrice && !isExecutingLimitOrder) {
        // Create watch entry for limitPrice (order will be executed when price matches)
        // Validate body based on side and execution type
        if (side === "Buy" && executionType === ("BNSL" as const)) {
          const { error } = orderSchemas.optionsBuyBNSL.validate(req.body);
          if (error) {
            throw new AppError(error.details[0].message, 400);
          }
        } else if (side === "Buy" && executionType === ("SNBL" as const)) {
          const { error } = orderSchemas.optionsBuySNBL.validate(req.body);
          if (error) {
            throw new AppError(error.details[0].message, 400);
          }
        } else if (side === "Sell" && executionType === ("BNSL" as const)) {
          const { error } = orderSchemas.optionsSellBNSL.validate(req.body);
          if (error) {
            throw new AppError(error.details[0].message, 400);
          }
        } else if (side === "Sell" && executionType === ("SNBL" as const)) {
          const { error } = orderSchemas.optionsSellSNBL.validate(req.body);
          if (error) {
            throw new AppError(error.details[0].message, 400);
          }
        }

        const result = await tradingService.createLimitPriceWatchEntry(
          req.user._id.toString(),
          {
            challengeId: req.body.challengeId,
            marketType: "Options",
            stockSymbol: req.body.stockSymbol,
            quantity: req.body.quantity,
            limitPrice: req.body.limitPrice,
            executionType: executionType as "BNSL" | "SNBL",
            side: side as "Buy" | "Sell",
            token: req.body.token,
            authToken: req.body.authToken,
            refreshToken: req.body.refreshToken,
            clientCode: req.body.clientCode,
            feedToken: req.body.feedToken,
            lotSize: req.body.lotSize,
            expiry: req.body.expiry,
            stockPrice: req.body.stockPrice, // For Options SNBL
            target: req.body.target,
            stopLoss: req.body.stopLoss,
          }
        );
        ResponseHandler.success(
          res,
          result,
          "Limit price watch entry created successfully",
          201
        );
      } else if (orderType === "Market" || (hasLimitPrice && isExecutingLimitOrder)) {
        // Execute order immediately (Market order OR executing existing limit order)
        // When isExecutingLimitOrder is true, we're executing a matched limit order, not creating a new one
        // Validate body based on side and execution type
        if (side === "Buy" && executionType === ("BNSL" as const)) {
          const { error } = orderSchemas.optionsBuyBNSL.validate(req.body);
          if (error) {
            throw new AppError(error.details[0].message, 400);
          }
        } else if (side === "Buy" && executionType === ("SNBL" as const)) {
          const { error } = orderSchemas.optionsBuySNBL.validate(req.body);
          if (error) {
            throw new AppError(error.details[0].message, 400);
          }
        } else if (side === "Sell" && executionType === ("BNSL" as const)) {
          const { error } = orderSchemas.optionsSellBNSL.validate(req.body);
          if (error) {
            throw new AppError(error.details[0].message, 400);
          }
        } else if (side === "Sell" && executionType === ("SNBL" as const)) {
          const { error } = orderSchemas.optionsSellSNBL.validate(req.body);
          if (error) {
            throw new AppError(error.details[0].message, 400);
          }
        }

        const result = await tradingService.executeOptionsOrdersBNSLAndSNBL(
          req.user._id.toString(),
          side as "Buy" | "Sell",
          req.body,
          executionType
        );

        // Check if target or stopLoss is present (but limitPrice is NOT present)
        const hasTarget = req.body.target !== undefined && req.body.target !== null && req.body.target > 0;
        const hasStopLoss = req.body.stopLoss !== undefined && req.body.stopLoss !== null && req.body.stopLoss > 0;
        const shouldCreateTargetStopLossWatch = !hasLimitPrice && (hasTarget || hasStopLoss);

        // If target or stopLoss is present (and limitPrice is NOT), create watch entry
        if (shouldCreateTargetStopLossWatch) {
          const entryPrice = req.body.boughtAtPrice || req.body.soldAtPrice || req.body.entryPrice;

          if (!entryPrice) {
            console.warn('⚠️ Cannot create target/stopLoss watch entry: entryPrice not found in request');
          } else if (!req.body.token) {
            console.warn('⚠️ Cannot create target/stopLoss watch entry: token not provided');
          } else {
            try {
              await tradingService.createTargetStopLossWatchEntry(
                req.user._id.toString(),
                {
                  challengeId: req.body.challengeId,
                  challengeParticipationId: req.body.challengeParticipationId,
                  marketType: "Options",
                  stockSymbol: req.body.stockSymbol,
                  quantity: req.body.quantity,
                  entryPrice: entryPrice,
                  executionType: executionType as "BNSL" | "SNBL",
                  side: side as "Buy" | "Sell",
                  token: req.body.token,
                  authToken: req.body.authToken,
                  refreshToken: req.body.refreshToken,
                  clientCode: req.body.clientCode,
                  feedToken: req.body.feedToken,
                  lotSize: req.body.lotSize,
                  expiry: req.body.expiry,
                  stockPrice: req.body.stockPrice,
                  target: req.body.target,
                  stopLoss: req.body.stopLoss,
                }
              );
            } catch (error: any) {
              console.error('❌ Failed to create target/stopLoss watch entry:', error.message);
              // Don't fail the request if watch entry creation fails
            }
          }
        }

        ResponseHandler.success(
          res,
          result,
          "Options order executed successfully",
          201
        );
      } else {
        throw new AppError(
          "This combination of orderType and executionType is not yet supported",
          400
        );
      }
    } catch (error) {
      next(error);
    }
  }

  /**
   * Delete watch entry (limit order, target, or stopLoss)
   * DELETE /api/v1/orders/limit
   * 
   * Supports deletion of:
   * - Limit orders (orderType: 'Limit')
   * - Market orders with target/stopLoss (orderType: 'Market' with target or stopLoss)
   */
  public static async deleteLimitOrder(
    req: CustomRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      if (!req.user?._id) {
        throw new AppError("User not authenticated", 401);
      }

      const { userId, challengeId, _id } = req.body;

      // Validate that the userId matches the authenticated user
      if (userId !== req.user._id.toString()) {
        throw new AppError("User ID mismatch. You can only delete your own limit orders.", 403);
      }

      const result = await tradingService.deleteLimitOrder(
        userId,
        challengeId,
        _id
      );

      ResponseHandler.success(res, result, result.message || "Watch entry deleted successfully");
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get watch entries for execution monitoring
   * GET /api/v1/orders/watch-entries
   * Query params: challengeParticipationId (optional), token (optional)
   */
  public static async getWatchEntries(
    req: CustomRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      if (!req.user?._id) {
        throw new AppError("User not authenticated", 401);
      }

      const userId = req.user._id.toString();
      const { challengeParticipationId, token } = req.query;

      // Get watch entries from in-memory storage
      let memoryEntries: any[] = [];
      if (token) {
        // Get by token
        memoryEntries = getWatchEntriesByToken(token as string);
        // Filter by user if needed
        memoryEntries = memoryEntries.filter(e => e.userId === userId);
      } else {
        // Get all entries for user
        memoryEntries = getWatchEntriesByUserId(userId);
      }

      // Filter by challengeParticipationId if provided
      if (challengeParticipationId) {
        memoryEntries = memoryEntries.filter(
          e => e.challengeParticipationId === challengeParticipationId
        );
      }

      // Get watch entries from database
      const dbQuery: any = {
        userId: req.user._id,
        isActive: true,
        executed: false,
      };

      if (challengeParticipationId) {
        dbQuery.challengeParticipationId = challengeParticipationId;
      }

      if (token) {
        dbQuery.token = String(token).trim();
      }

      const dbEntries = await StockToWatchForLimit.find(dbQuery)
        .populate('challengeParticipationId', 'challengeId')
        .lean();

      // Format memory entries (exclude sensitive tokens)
      const formattedMemoryEntries = memoryEntries.map(entry => ({
        id: entry.id,
        challengeParticipationId: entry.challengeParticipationId,
        userId: entry.userId,
        marketType: entry.marketType,
        stockSymbol: entry.stockSymbol,
        quantity: entry.quantity,
        orderType: entry.orderType,
        side: entry.side,
        entryPrice: entry.entryPrice,
        token: entry.token,
        limitPrice: entry.limitPrice,
        stopLoss: entry.stopLoss,
        target: entry.target,
        executionType: entry.executionType,
        lotSize: entry.lotSize,
        expiry: entry.expiry,
        stockPrice: entry.stockPrice,
        isActive: entry.isActive,
        executed: entry.executed,
        hasTokens: !!(entry.authToken && entry.refreshToken && entry.clientCode && entry.feedToken),
        // Don't expose actual tokens
      }));

      // Format database entries
      const formattedDbEntries = dbEntries.map(entry => ({
        id: entry._id.toString(),
        challengeParticipationId: entry.challengeParticipationId.toString(),
        userId: entry.userId.toString(),
        marketType: entry.marketType,
        stockSymbol: entry.stockSymbol,
        quantity: entry.quantity,
        orderType: entry.orderType,
        side: entry.side,
        entryPrice: entry.entryPrice,
        token: entry.token,
        limitPrice: entry.limitPrice,
        stopLoss: entry.stopLoss,
        target: entry.target,
        executionType: entry.executionType,
        lotSize: entry.lotSize,
        expiry: entry.expiry,
        stockPrice: entry.stockPrice,
        isActive: entry.isActive,
        executed: entry.executed,
        executedAt: entry.executedAt,
        createdAt: entry.createdAt,
        updatedAt: entry.updatedAt,
        hasTokens: !!(entry.authToken && entry.refreshToken && entry.clientCode && entry.feedToken),
        // Don't expose actual tokens
      }));

      // Check subscription status (if WebSocketManager is accessible)
      let subscriptionInfo: any = null;
      try {
        const { WebSocketManager } = await import("../services/WebSocketManager");
        // Note: This requires WebSocketManager to be accessible, which might need refactoring
        // For now, we'll skip subscription status check
      } catch (error) {
        // WebSocketManager not accessible, skip subscription info
      }

      ResponseHandler.success(
        res,
        {
          summary: {
            memoryEntriesCount: formattedMemoryEntries.length,
            databaseEntriesCount: formattedDbEntries.length,
            activeEntries: formattedMemoryEntries.filter(e => e.isActive && !e.executed).length,
            executedEntries: formattedMemoryEntries.filter(e => e.executed).length,
          },
          memoryEntries: formattedMemoryEntries,
          databaseEntries: formattedDbEntries,
          // Show entries that are in memory but not in DB (sync issue)
          onlyInMemory: formattedMemoryEntries.filter(
            mem => !formattedDbEntries.some(db => db.id === mem.id)
          ),
          // Show entries that are in DB but not in memory (sync issue)
          onlyInDatabase: formattedDbEntries.filter(
            db => !formattedMemoryEntries.some(mem => mem.id === db.id)
          ),
        },
        "Watch entries retrieved successfully"
      );
    } catch (error) {
      next(error);
    }
  }
}
