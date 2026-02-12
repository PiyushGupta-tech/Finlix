/**
 * Utility functions to handle null/undefined values from API responses
 * Converts null/undefined to appropriate default values based on type
 */

/**
 * Safely converts a value to a number, returning 0 if null/undefined
 */
export function safeNumber(value: number | null | undefined): number {
  return value ?? 0;
}

/**
 * Safely converts a value to a string, returning empty string if null/undefined
 */
export function safeString(value: string | null | undefined): string {
  return value ?? "";
}

/**
 * Safely converts a value to a boolean, returning false if null/undefined
 */
export function safeBoolean(value: boolean | null | undefined): boolean {
  return value ?? false;
}

/**
 * Safely converts a value to an array, returning empty array if null/undefined
 */
export function safeArray<T>(value: T[] | null | undefined): T[] {
  return value ?? [];
}

/**
 * Sanitizes an object by converting all null/undefined values to appropriate defaults
 * Based on the type of the first non-null value or explicit type checking
 */
export function sanitizeObject<T extends Record<string, unknown>>(obj: T): T {
  if (!obj || typeof obj !== 'object') {
    return obj;
  }

  const sanitized = { ...obj };

  for (const key in sanitized) {
    const value = sanitized[key];

    if (value === null || value === undefined) {
      // Infer type from key name or set to appropriate default
      if (typeof key === 'string') {
        if (
          key.toLowerCase().includes('count') ||
          key.toLowerCase().includes('total') ||
          key.toLowerCase().includes('amount') ||
          key.toLowerCase().includes('balance') ||
          key.toLowerCase().includes('price') ||
          key.toLowerCase().includes('value') ||
          key.toLowerCase().includes('loss') ||
          key.toLowerCase().includes('profit') ||
          key.toLowerCase().includes('drawdown') ||
          key.toLowerCase().includes('target') ||
          key.toLowerCase().includes('remaining') ||
          key.toLowerCase().includes('achieved') ||
          key.toLowerCase().includes('percentage') ||
          key.toLowerCase().includes('rate')
        ) {
          (sanitized[key] as number) = 0;
        } else if (
          key.toLowerCase().includes('active') ||
          key.toLowerCase().includes('is') ||
          key.toLowerCase().includes('has')
        ) {
          (sanitized[key] as boolean) = false;
        } else if (Array.isArray(value)) {
          (sanitized[key] as unknown[]) = [];
        } else {
          // Default to empty string for other cases
          (sanitized[key] as string) = '';
        }
      }
    } else if (typeof value === 'object' && !Array.isArray(value)) {
      // Recursively sanitize nested objects
      sanitized[key] = sanitizeObject(value as Record<string, unknown>) as T[Extract<keyof T, string>];
    } else if (Array.isArray(value)) {
      // Sanitize array elements
      sanitized[key] = value.map(item => 
        typeof item === 'object' && item !== null ? sanitizeObject(item as Record<string, unknown>) : item
      ) as T[Extract<keyof T, string>];
    }
  }

  return sanitized;
}

/**
 * Type-safe sanitizer that maintains TypeScript types
 */
export function sanitizeApiResponse<T>(data: T): T {
  if (Array.isArray(data)) {
    return data.map(item => sanitizeObject(item as Record<string, unknown>)) as T;
  }
  if (typeof data === 'object' && data !== null) {
    return sanitizeObject(data as Record<string, unknown>) as T;
  }
  return data;
}

