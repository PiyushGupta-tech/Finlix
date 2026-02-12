import { Response } from 'express';
import { ApiResponse, PaginatedResponse } from '../types';

export class ResponseHandler {
  public static success<T>(res: Response, data: T, message: string = 'Success', statusCode: number = 200): void {
    const response: ApiResponse<T> = {
      success: true,
      message,
      data,
    };
    res.status(statusCode).json(response);
  }

  public static error(res: Response, message: string, statusCode: number = 500, error?: string): void {
    const response: ApiResponse = {
      success: false,
      message,
      error,
    };
    res.status(statusCode).json(response);
  }

  public static paginated<T>(
    res: Response,
    data: T[],
    pagination: {
      page: number;
      limit: number;
      total: number;
      pages: number;
    },
    message: string = 'Success',
    statusCode: number = 200
  ): void {
    const response: PaginatedResponse<T> = {
      success: true,
      message,
      data,
      pagination,
    };
    res.status(statusCode).json(response);
  }
}
