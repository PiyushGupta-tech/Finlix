/**
 * Global in-memory storage for stock watch entries
 * Structure: Map<userId, Map<challengeParticipationId, WatchEntry[]>>
 */
type WatchEntry = {
  id: string;
  challengeParticipationId: string;
  userId: string;
  marketType: 'Equity' | 'Options' | 'Futures';
  stockSymbol: string;
  quantity: number;
  orderType: 'Market' | 'Limit';
  side: 'Buy' | 'Sell';
  entryPrice: number;
  token: string;
  profitLoss: number;
  totalAmount?: number;
  limitPrice?: number;
  stopLoss: number;
  target?: number; // Target price for profit taking
  executionType?: 'BNSL' | 'SNBL'; // Execution type for watch entries
  holdingId?: string; // Reference to Holding (for Market orders with target/stopLoss)
  tradeId?: string; // Reference to Trade (for Market orders with target/stopLoss - stores original tradeId to update exitPrice)
  authToken?: string; // AngelOne access token for WebSocket connection
  refreshToken?: string; // AngelOne refresh token
  clientCode?: string; // AngelOne client code
  feedToken?: string; // AngelOne feed token
  lotSize?: number; // Lot size for Options and Futures
  expiry?: Date; // Expiry date for Options and Futures
  stockPrice?: number; // Stock price for Options SNBL
  isActive: boolean;
  executed: boolean;
};

// Global storage: userId -> challengeParticipationId -> WatchEntry[]
const watchStorage = new Map<string, Map<string, WatchEntry[]>>();

/**
 * Add a watch entry to global storage
 */
export function addWatchEntry(entry: WatchEntry): void {
  const { userId, challengeParticipationId } = entry;
  
  if (!watchStorage.has(userId)) {
    watchStorage.set(userId, new Map());
  }
  
  const userWatchMap = watchStorage.get(userId)!;
  
  if (!userWatchMap.has(challengeParticipationId)) {
    userWatchMap.set(challengeParticipationId, []);
  }
  
  const challengeEntries = userWatchMap.get(challengeParticipationId)!;
  challengeEntries.push(entry);
  // Log entry without sensitive token information
  const { authToken, refreshToken, clientCode, feedToken, ...safeEntry } = entry;
  const isProduction = process.env.NODE_ENV === 'production';
  if (!isProduction) {
    console.log("_ ~ stockWatchStorage.ts:45 ~ addWatchEntry ~ entry:", safeEntry);
  }
}

/**
 * Get watch entries by userId and challengeParticipationId
 */
export function getWatchEntries(userId: string, challengeParticipationId: string): WatchEntry[] {
  const userWatchMap = watchStorage.get(userId);
  if (!userWatchMap) {
    return [];
  }
  
  return userWatchMap.get(challengeParticipationId) || [];
}

/**
 * Get all watch entries for a user
 */
export function getWatchEntriesByUserId(userId: string): WatchEntry[] {
  const userWatchMap = watchStorage.get(userId);
  if (!userWatchMap) {
    return [];
  }
  
  const allEntries: WatchEntry[] = [];
  for (const entries of userWatchMap.values()) {
    allEntries.push(...entries);
  }
  
  return allEntries;
}

/**
 * Get watch entries by token (for price updates)
 * Handles both string and number token formats
 */
export function getWatchEntriesByToken(token: string | number): WatchEntry[] {
  const allEntries: WatchEntry[] = [];
  
  // Normalize token to string for comparison
  const normalizedToken = String(token).trim();
  
  for (const userWatchMap of watchStorage.values()) {
    for (const entries of userWatchMap.values()) {
      // Compare tokens as strings (handle both string and number formats)
      const matchingEntries = entries.filter(entry => {
        const entryToken = String(entry.token).trim();
        const matches = entryToken === normalizedToken && entry.isActive && !entry.executed;
        return matches;
      });
      allEntries.push(...matchingEntries);
    }
  }
  
  return allEntries;
}

/**
 * Update watch entry by id
 */
export function updateWatchEntry(entryId: string, updates: Partial<WatchEntry>): boolean {
  for (const userWatchMap of watchStorage.values()) {
    for (const entries of userWatchMap.values()) {
      const index = entries.findIndex(entry => entry.id === entryId);
      if (index !== -1) {
        entries[index] = { ...entries[index], ...updates };
        return true;
      }
    }
  }
  
  return false;
}

/**
 * Remove watch entry by id
 * Also cleans up empty arrays and maps to prevent memory leaks
 */
export function removeWatchEntry(entryId: string): boolean {
  // Normalize entryId to string for comparison
  const normalizedId = String(entryId).trim();
  
  for (const [userId, userWatchMap] of watchStorage.entries()) {
    for (const [challengeParticipationId, entries] of userWatchMap.entries()) {
      const index = entries.findIndex(entry => String(entry.id).trim() === normalizedId);
      if (index !== -1) {
        entries.splice(index, 1);
        
        // Clean up empty arrays
        if (entries.length === 0) {
          userWatchMap.delete(challengeParticipationId);
        }
        
        // Clean up empty user maps
        if (userWatchMap.size === 0) {
          watchStorage.delete(userId);
        }
        
        console.log(`✅ Removed watch entry ${normalizedId} from in-memory storage (user: ${userId}, challenge: ${challengeParticipationId})`);
        return true;
      }
    }
  }
  
  console.warn(`⚠️ Watch entry ${normalizedId} not found in in-memory storage`);
  return false;
}

/**
 * Clear all watch entries from in-memory storage
 */
export function clearAllWatchEntries(): void {
  watchStorage.clear();
  console.log('✅ All watch entries cleared from in-memory storage');
}

/**
 * Load watch entries from database into in-memory storage
 * Call this on server startup to ensure all active watch entries are in memory
 */
export async function loadWatchEntriesFromDatabase(): Promise<void> {
  try {
    const { StockToWatchForLimit } = await import('../models/StockToWatchForLimit');
    
    // Load all active, non-executed watch entries
    const activeEntries = await StockToWatchForLimit.find({
      isActive: true,
      executed: false,
    }).lean();

    console.log(`📊 Loading ${activeEntries.length} active watch entries from database into memory...`);

    for (const entry of activeEntries) {
      addWatchEntry({
        id: entry._id.toString(),
        challengeParticipationId: entry.challengeParticipationId.toString(),
        userId: entry.userId.toString(),
        marketType: entry.marketType,
        stockSymbol: entry.stockSymbol,
        quantity: entry.quantity,
        orderType: entry.orderType,
        side: entry.side,
        entryPrice: entry.entryPrice,
        token: String(entry.token).trim(),
        profitLoss: entry.profitLoss,
        totalAmount: entry.totalAmount,
        limitPrice: entry.limitPrice,
        stopLoss: entry.stopLoss,
        target: entry.target,
        executionType: entry.executionType,
        holdingId: entry.holdingId?.toString(),
        tradeId: entry.tradeId?.toString(), // Load tradeId from database
        authToken: entry.authToken,
        refreshToken: entry.refreshToken,
        clientCode: entry.clientCode,
        feedToken: entry.feedToken,
        lotSize: entry.lotSize,
        expiry: entry.expiry,
        stockPrice: entry.stockPrice,
        isActive: entry.isActive,
        executed: entry.executed,
      });
    }

    console.log(`✅ Loaded ${activeEntries.length} watch entries into memory`);
  } catch (error: any) {
    console.error('❌ Failed to load watch entries from database:', error.message);
    throw error;
  }
}
