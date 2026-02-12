export interface PhaseHistoryTableInterface {
  name: string;
  activeChallenges: number;
  isActive: boolean;
  totalTradesExecuted: number;
}

export type PhaseHistoryCollection = Record<
  "phaseOne" | "phaseTwo" | "phaseThree",
  PhaseHistoryTableInterface[]
>;

export const emptyPhaseHistory: PhaseHistoryCollection = {
  phaseOne: [],
  phaseTwo: [],
  phaseThree: [],
};
