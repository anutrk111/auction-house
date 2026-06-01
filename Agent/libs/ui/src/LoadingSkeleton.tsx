import React from 'react';

interface LoadingSkeletonProps {
  lines?: number;
  className?: string;
}

export function LoadingSkeleton({ lines = 3, className }: LoadingSkeletonProps) {
  return (
    <div className={`animate-pulse space-y-3 ${className || ''}`}>
      {Array.from({ length: lines }, (_, i) => (
        <div key={i} className={`h-4 bg-gray-200 rounded ${i === 0 ? 'w-3/4' : i === lines - 1 ? 'w-1/2' : 'w-full'}`} />
      ))}
    </div>
  );
}
