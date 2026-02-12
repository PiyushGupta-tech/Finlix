import React from 'react';

export default function SkeletonLoader() {
  return (
    <div className="flex flex-col  ">
      <div className="w-full max-w-sm bg-white rounded-lg shadow p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-4 bg-gray-300 rounded w-2/4" />
          <div className="h-4 bg-gray-300 rounded w-2/6" />
          <div className="h-4 bg-gray-300 rounded w-2/3" />
          {/* <div className="h-48 bg-gray-200 rounded mt-4" /> */}
        </div>
      </div>
    </div>
  );
}
