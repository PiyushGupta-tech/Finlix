// Mock data for RTK Query APIs
export const mockData = {
  // Auth mock data
  auth: {
    login: {
      success: true,
      message: "Login successful",
      data: {
        user: {
          id: 1,
          email: "test@example.com",
          name: "Test User",
          role: "user",
        },
        token: "mock-jwt-token-12345",
      },
    },
    register: {
      success: true,
      message: "User registered successfully",
      data: {
        user: {
          id: 999,
          email: "newuser@example.com",
          name: "New User",
          role: "user",
        },
        token: "mock-jwt-token-67890",
      },
    },
    logout: {
      success: true,
      message: "Logout successful",
    },
    health: {
      success: true,
      message: "Service is healthy",
      timestamp: "2024-01-15T10:30:00Z",
    },
  },
  userDashboard: {
    activeChallenges: 3,
    totalPL: 7000,
    totalPLPercentage: 5,
    totalTrades: 35,
  },

  userChallengesData: [
    {
      challengeUniqueID: "prd",
      challengeName: "Challenge - Alpha",
      totalPL: 3,
      totalTrades: 23,
      winRate: 2,
      target: 45000,
      targetAchieved: 25,
      currentBalance: 26000,
      maxLoss: 50000,
      lossUntilNow: 2,
      maxDrawdown: 3,
      drawdownForToday: 1,
      isActive: true,
      phase: "One",
      toAchieve: 12000,
      profit: true,
      tradingHistory: [
        {
          name: "Adani Ports",
          boughtOn: new Date().toLocaleDateString(),
          soldOn: null,
          totalPL: 12000,
          totalPLPercentage: 5,
          marketType: "Futures",
        },
      ],
    },
  ],
  // Challenges mock data
  challenges: {
    list: [
      {
        id: 1,
        name: "Beginner Challenge",
        description: "Perfect for new traders",
        status: "active",
        balance: 10000,
        profitTarget: 1000,
        maxDrawdown: 500,
        startDate: "2024-01-01",
        endDate: "2024-12-31",
      },
      {
        id: 2,
        name: "Advanced Challenge",
        description: "For experienced traders",
        status: "completed",
        balance: 25000,
        profitTarget: 2500,
        maxDrawdown: 1250,
        startDate: "2024-01-01",
        endDate: "2024-12-31",
      },
      {
        id: 3,
        name: "Expert Challenge",
        description: "For professional traders",
        status: "pending",
        balance: 50000,
        profitTarget: 5000,
        maxDrawdown: 2500,
        startDate: "2024-01-01",
        endDate: "2024-12-31",
      },
    ],
    tradingHistory: [
      {
        id: 1,
        challengeID: 1,
        symbol: "AAPL",
        action: "buy",
        quantity: 10,
        price: 150.0,
        timestamp: "2024-01-15T10:30:00Z",
        profit: 50.0,
      },
      {
        id: 2,
        challengeID: 1,
        symbol: "GOOGL",
        action: "sell",
        quantity: 5,
        price: 2800.0,
        timestamp: "2024-01-15T14:45:00Z",
        profit: 200.0,
      },
      {
        id: 3,
        challengeID: 2,
        symbol: "TSLA",
        action: "buy",
        quantity: 20,
        price: 200.0,
        timestamp: "2024-01-16T09:15:00Z",
        profit: -100.0,
      },
    ],
  },

  // Admin mock data
  admin: {
    dashboard: {
      totalUsers: { count: 12, increaseSinceLastMonth: 4 },
      usersInPhases: {
        phaseOne: { count: 7, increaseSinceLastMonth: 7 },
        phaseTwo: { count: 7, increaseSinceLastMonth: 7 },
        phaseThree: { count: 7, increaseSinceLastMonth: 7 },
      },
      userLoginsToday: { count: 2, increaseSinceLastMonth: 3 },
      monthWiseUserLogin: [
        {
          January: 9,
          February: 9,
          March: 9,
          April: 9,
          May: 9,
          June: 9,
          July: 9,
        },
      ],
    },
    users: [
      {
        id: 1,
        name: "Alice Johnson",
        email: "alice@example.com",
        role: "user",
        status: "active",
        joinDate: "2024-01-01",
        totalTrades: 45,
        winRate: 68.5,
      },
      {
        id: 2,
        name: "Bob Smith",
        email: "bob@example.com",
        role: "admin",
        status: "active",
        joinDate: "2023-12-15",
        totalTrades: 120,
        winRate: 72.3,
      },
      {
        id: 3,
        name: "Carol Davis",
        email: "carol@example.com",
        role: "user",
        status: "inactive",
        joinDate: "2024-02-01",
        totalTrades: 23,
        winRate: 52.1,
      },
    ],
    transactions: [
      {
        id: 1,
        name: "John Doe",
        requested: 5000,
        active: true,
        status: "pending",
        date: "2024-01-15",
        type: "withdrawal",
        accountNumber: "****1234",
      },
      {
        id: 2,
        name: "Jane Smith",
        requested: 10000,
        active: false,
        status: "approved",
        date: "2024-01-14",
        type: "deposit",
        accountNumber: "****5678",
      },
      {
        id: 3,
        name: "Mike Wilson",
        requested: 2500,
        active: true,
        status: "rejected",
        date: "2024-01-13",
        type: "withdrawal",
        accountNumber: "****9012",
      },
    ],
  },

  // Market data
  market: {
    leaders: [
      {
        id: 1,
        symbol: "AAPL",
        name: "Apple Inc.",
        price: 150.25,
        change: 2.15,
        changePercent: 1.45,
        volume: 45000000,
      },
      {
        id: 2,
        symbol: "GOOGL",
        name: "Alphabet Inc.",
        price: 2800.5,
        change: -15.25,
        changePercent: -0.54,
        volume: 1200000,
      },
      {
        id: 3,
        symbol: "TSLA",
        name: "Tesla Inc.",
        price: 200.75,
        change: 8.5,
        changePercent: 4.42,
        volume: 25000000,
      },
    ],
    holdings: [
      {
        id: 1,
        symbol: "AAPL",
        name: "Apple Inc.",
        quantity: 10,
        avgPrice: 145.5,
        currentPrice: 150.25,
        totalValue: 1502.5,
        profit: 47.5,
        profitPercent: 3.27,
      },
      {
        id: 2,
        symbol: "GOOGL",
        name: "Alphabet Inc.",
        quantity: 2,
        avgPrice: 2850.0,
        currentPrice: 2800.5,
        totalValue: 5601.0,
        profit: -99.0,
        profitPercent: -1.74,
      },
    ],
  },
};

// Helper function to simulate API delay
export const simulateApiDelay = (ms: number = 500) =>
  new Promise((resolve) => setTimeout(resolve, ms));

// Helper function to simulate random success/failure (disabled for SSR consistency)
export const simulateRandomError = () => false;
