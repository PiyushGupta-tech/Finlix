'use client';

import PhaseHistoryTable from '@/components/PhaseHistory/PhaseHistoryTable';
import { useState } from 'react';

export const PHASE_HISTORY = {
  one: 'One',
  two: 'Two',
  three: 'Three',
} as const;

const ACTIVE_CLASS =
  'underline decoration-green-600 decoration-2 underline-offset-8 cursor-default';

type PhaseHistoryState = (typeof PHASE_HISTORY)[keyof typeof PHASE_HISTORY];

export default function PhaseHistoryPage() {
  const [phaseHistoryState, setPhaseHistoryState] = useState<PhaseHistoryState>(PHASE_HISTORY.one);

  return (
    <div>
      <div className="flex gap-5 text-gray-600 text-sm font-semibold">
        {Object.keys(PHASE_HISTORY).map((key) => {
          const typedKey = key as keyof typeof PHASE_HISTORY;
          const isActive = phaseHistoryState === PHASE_HISTORY[typedKey];

          return (
            <p
              key={typedKey}
              onClick={() => setPhaseHistoryState(PHASE_HISTORY[typedKey])}
              className={isActive ? ACTIVE_CLASS : 'cursor-pointer'}
            >
              {PHASE_HISTORY[typedKey]}
            </p>
          );
        })}
      </div>
      <div className="mt-3">
        <PhaseHistoryTable phaseHistoryState={phaseHistoryState} />
      </div>
    </div>
  );
}