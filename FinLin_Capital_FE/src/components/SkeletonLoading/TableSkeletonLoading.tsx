"use client";

import React from "react";

interface TableSkeletonLoadingProps {
  rows?: number;
  columns?: number;
}

export default function TableSkeletonLoading({ 
  rows = 5, 
  columns = 5 
}: TableSkeletonLoadingProps) {
  // Predefined width pattern to keep SSR and client renders deterministic
  const widthPattern = [60, 72, 84, 68, 76];

  return (
    <div className="w-full rounded-2xl border border-white/10 bg-gradient-to-br from-slate-900/90 via-slate-800/90 to-slate-900/90 p-6 backdrop-blur-xl">
      {/* Table Header Skeleton */}
      <div className="mb-4 flex gap-4 border-b border-white/10 pb-4">
        {Array.from({ length: columns }).map((_, colIndex) => (
          <div
            key={`header-${colIndex}`}
            className="flex-1 animate-pulse"
          >
            <div className="h-4 w-3/4 rounded bg-slate-700/50" />
          </div>
        ))}
      </div>

      {/* Table Body Skeleton */}
      <div className="space-y-3">
        {Array.from({ length: rows }).map((_, rowIndex) => (
          <div
            key={`row-${rowIndex}`}
            className="flex gap-4 rounded-xl border border-white/5 bg-white/5 p-4 backdrop-blur-sm"
          >
            {Array.from({ length: columns }).map((_, colIndex) => (
              <div
                key={`cell-${rowIndex}-${colIndex}`}
                className="flex-1 animate-pulse"
              >
                <div
                  className="h-6 rounded bg-slate-700/50"
                  style={{
                    // Deterministic width based on row/column index to avoid hydration mismatches
                    width: `${widthPattern[(rowIndex * columns + colIndex) % widthPattern.length]}%`,
                    animationDelay: `${(rowIndex * columns + colIndex) * 0.05}s`,
                  }}
                />
              </div>
            ))}
          </div>
        ))}
      </div>

      {/* Loading Text */}
      <div className="mt-6 text-center">
        <p className="text-sm text-slate-400 animate-pulse">
          Loading market data...
        </p>
      </div>
    </div>
  );
}

