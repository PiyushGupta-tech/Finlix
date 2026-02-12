import { Document, Model, FilterQuery, UpdateQuery, QueryOptions } from 'mongoose';
import { AppError } from '../middleware/errorHandler';

export interface PaginationOptions {
  page: number;
  limit: number;
  sort?: string;
  order?: 'asc' | 'desc';
}

export interface PaginatedResult<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
}

export interface FilterOptions {
  search?: string;
  [key: string]: any;
}

export abstract class BaseService<T extends Document> {
  protected model: Model<T>;

  constructor(model: Model<T>) {
    this.model = model;
  }

  /**
   * Create a new document
   */
  async create(data: Partial<T>): Promise<T> {
    try {
      const document = new this.model(data);
      return await document.save();
    } catch (error) {
      throw this.handleError(error);
    }
  }

  /**
   * Find document by ID
   */
  async findById(id: string): Promise<T | null> {
    try {
      return await this.model.findById(id);
    } catch (error) {
      throw this.handleError(error);
    }
  }

  /**
   * Find document by ID or throw error if not found
   */
  async findByIdOrThrow(id: string, errorMessage: string = 'Document not found'): Promise<T> {
    const document = await this.findById(id);
    if (!document) {
      throw new AppError(errorMessage, 404);
    }
    return document;
  }

  /**
   * Find documents with pagination and filtering
   */
  async findWithPagination(
    filter: FilterQuery<T> = {},
    options: PaginationOptions = { page: 1, limit: 10 }
  ): Promise<PaginatedResult<T>> {
    try {
      const { page, limit, sort = 'createdAt', order = 'desc' } = options;
      const skip = (page - 1) * limit;
      const sortOrder = order === 'asc' ? 1 : -1;

      const [data, total] = await Promise.all([
        this.model.find(filter).sort({ [sort]: sortOrder }).skip(skip).limit(limit),
        this.model.countDocuments(filter),
      ]);

      return {
        data,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit),
        },
      };
    } catch (error) {
      throw this.handleError(error);
    }
  }

  /**
   * Find all documents
   */
  async findAll(filter: FilterQuery<T> = {}): Promise<T[]> {
    try {
      return await this.model.find(filter);
    } catch (error) {
      throw this.handleError(error);
    }
  }

  /**
   * Update document by ID
   */
  async updateById(id: string, updateData: UpdateQuery<T>): Promise<T | null> {
    try {
      return await this.model.findByIdAndUpdate(id, updateData, {
        new: true,
        runValidators: true,
      });
    } catch (error) {
      throw this.handleError(error);
    }
  }

  /**
   * Update document by ID or throw error if not found
   */
  async updateByIdOrThrow(
    id: string,
    updateData: UpdateQuery<T>,
    errorMessage: string = 'Document not found'
  ): Promise<T> {
    const document = await this.updateById(id, updateData);
    if (!document) {
      throw new AppError(errorMessage, 404);
    }
    return document;
  }

  /**
   * Delete document by ID (soft delete)
   */
  async deleteById(id: string, softDeleteField: string = 'isActive'): Promise<boolean> {
    try {
      const updateData: any = { [softDeleteField]: false };
      const result = await this.model.findByIdAndUpdate(id, updateData);
      return !!result;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  /**
   * Hard delete document by ID
   */
  async hardDeleteById(id: string): Promise<boolean> {
    try {
      const result = await this.model.findByIdAndDelete(id);
      return !!result;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  /**
   * Check if document exists
   */
  async exists(filter: FilterQuery<T>): Promise<boolean> {
    try {
      const count = await this.model.countDocuments(filter);
      return count > 0;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  /**
   * Count documents
   */
  async count(filter: FilterQuery<T> = {}): Promise<number> {
    try {
      return await this.model.countDocuments(filter);
    } catch (error) {
      throw this.handleError(error);
    }
  }

  /**
   * Bulk update documents
   */
  async bulkUpdate(
    filter: FilterQuery<T>,
    updateData: UpdateQuery<T>
  ): Promise<{ matchedCount: number; modifiedCount: number }> {
    try {
      const result = await this.model.updateMany(filter, updateData, { runValidators: true });
      return {
        matchedCount: result.matchedCount,
        modifiedCount: result.modifiedCount,
      };
    } catch (error) {
      throw this.handleError(error);
    }
  }

  /**
   * Build search filter for text search
   */
  protected buildSearchFilter(searchTerm: string, searchFields: string[]): any {
    if (!searchTerm || !searchFields.length) return {};

    return {
      $or: searchFields.map(field => ({
        [field]: { $regex: searchTerm, $options: 'i' },
      })),
    };
  }

  /**
   * Build range filter for numeric fields
   */
  protected buildRangeFilter(
    field: string,
    min?: number,
    max?: number
  ): any {
    if (min === undefined && max === undefined) return {};

    const rangeFilter: any = {};
    if (min !== undefined) rangeFilter.$gte = min;
    if (max !== undefined) rangeFilter.$lte = max;

    return { [field]: rangeFilter };
  }

  /**
   * Handle errors and convert to AppError
   */
  protected handleError(error: any): AppError {
    if (error instanceof AppError) {
      return error;
    }

    // Handle MongoDB duplicate key error
    if (error.code === 11000) {
      const field = Object.keys(error.keyPattern)[0];
      return new AppError(`${field} already exists`, 400);
    }

    // Handle MongoDB validation error
    if (error.name === 'ValidationError') {
      const errors = Object.values(error.errors).map((err: any) => err.message);
      return new AppError(`Validation failed: ${errors.join(', ')}`, 400);
    }

    // Handle MongoDB cast error
    if (error.name === 'CastError') {
      return new AppError('Invalid ID format', 400);
    }

    // Default error
    return new AppError(error.message || 'Internal server error', 500);
  }
}
