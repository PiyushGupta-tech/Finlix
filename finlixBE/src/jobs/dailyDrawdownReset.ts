import { ChallengeParticipation } from '../models';

const IST_OFFSET_MINUTES = 330;

let timeoutHandle: NodeJS.Timeout | null = null;

export async function scheduleDailyDrawdownReset(): Promise<void> {
  await resetDrawdowns().catch(error =>
    console.error('Failed to perform initial daily drawdown reset', error)
  );
  scheduleNextReset();
}

export function stopDailyDrawdownReset(): void {
  if (timeoutHandle) {
    clearTimeout(timeoutHandle);
    timeoutHandle = null;
  }
}

async function resetDrawdowns(): Promise<void> {
  try {
    const now = new Date();
    const startOfTodayIST = getStartOfCurrentISTDay();

    await ChallengeParticipation.updateMany(
      {
        status: 'active',
        lastDrawdownReset: { $lt: startOfTodayIST },
      },
      {
        $set: {
          drawdownToday: 0,
          lastDrawdownReset: now,
        },
      }
    );

    console.log('✅ Daily drawdown reset executed at', now.toISOString());
  } catch (error) {
    console.error('❌ Daily drawdown reset failed:', error);
  }
}

function scheduleNextReset(): void {
  const msUntilNextReset = getMsUntilNextMidnightIST();

  timeoutHandle = setTimeout(async () => {
    await resetDrawdowns();
    scheduleNextReset();
  }, msUntilNextReset);
}

function getMsUntilNextMidnightIST(): number {
  const istNow = getCurrentISTDate();
  const nextMidnightIST = new Date(istNow);
  nextMidnightIST.setHours(24, 0, 0, 0);
  return nextMidnightIST.getTime() - istNow.getTime();
}

function getStartOfCurrentISTDay(): Date {
  const istNow = getCurrentISTDate();
  const istStart = new Date(istNow);
  istStart.setHours(0, 0, 0, 0);
  // Convert back to UTC
  return new Date(istStart.getTime() - IST_OFFSET_MINUTES * 60 * 1000);
}

function getCurrentISTDate(): Date {
  const now = new Date();
  const utcMillis = now.getTime() + now.getTimezoneOffset() * 60000;
  return new Date(utcMillis + IST_OFFSET_MINUTES * 60 * 1000);
}


