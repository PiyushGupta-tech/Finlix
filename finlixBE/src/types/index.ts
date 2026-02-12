import { Request, Response, NextFunction } from 'express';

export interface CustomRequest extends Request {
  user?: any;
}

export interface CustomResponse extends Response {}

export interface CustomNextFunction extends NextFunction {}

export interface ApiResponse<T = any> {
  success: boolean;
  message: string;
  data?: T;
  error?: string;
}

export interface PaginationQuery {
  page?: number;
  limit?: number;
  sort?: string;
  order?: 'asc' | 'desc';
}

export interface PaginatedResponse<T> extends ApiResponse<T[]> {
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
}

// Re-export trading types
export * from './trading';
