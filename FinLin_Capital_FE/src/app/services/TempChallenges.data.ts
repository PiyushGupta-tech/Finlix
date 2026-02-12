
export interface CHALLENGES_CARD_DATA_INTERFACE {
    id: string;
    name: string;
    challengeCost: number;
    accountSize: number;
    phase1Target: number;
    phase2Target: number;
    dailyDrawdown: number;
    maxDrawdown: number;
    description?: string;
}

export const TEMP_CHALLENGES_DATA = {
  starterChallenge: {
    "id": "starter",
    "name": "Starter Challenge",
    "challengeCost": 4999,
    "accountSize": 500000,
    "phase1Target": 10,
    "phase2Target": 8,
    "dailyDrawdown": 3,
    "maxDrawdown": 6,
    "description":"Description"
  },
  proChallenge: {
    "id": "pro",
    "name": "Pro Challenge",
    "challengeCost": 9999,
    "accountSize": 1000000,
    "phase1Target": 10,
    "phase2Target": 8,
    "dailyDrawdown": 3,
    "maxDrawdown": 6,
    "description":"Description"
  },
  eliteChallenge: {
    "id": "elite",
    "name": "Elite Challenge",
    "challengeCost": 24999,
    "accountSize": 2500000,
    "phase1Target": 10,
    "phase2Target": 8,
    "dailyDrawdown": 3,
    "maxDrawdown": 6,
    "description":"Description"
  },
  platinumChallenge: {
    "id": "platinum",
    "name": "Platinum Challenge",
    "challengeCost": 49999,
    "accountSize": 5000000,
    "phase1Target": 10,
    "phase2Target": 8,
    "dailyDrawdown": 3,
    "maxDrawdown": 6,
    "description":"Description"
  },
  diamondChallenge: {
    "id": "diamond",
    "name": "Diamond Challenge",
    "challengeCost": 99999,
    "accountSize": 10000000,
    "phase1Target": 10,
    "phase2Target": 8,
    "dailyDrawdown": 3,
    "maxDrawdown": 6,
    "description":"Description"
  },
};
