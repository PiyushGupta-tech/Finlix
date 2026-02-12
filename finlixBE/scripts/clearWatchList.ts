/**
 * Script to clear all watch entries from both in-memory storage and database
 * Run with: npx ts-node scripts/clearWatchList.ts
 */

import mongoose from 'mongoose';
import { config } from '../src/config';
import { StockToWatchForLimit } from '../src/models';
import { clearAllWatchEntries } from '../src/services/stockWatchStorage';

async function clearWatchList() {
  try {
    console.log('🔄 Connecting to database...');
    await mongoose.connect(config.database.mongoURI);
    console.log('✅ Connected to database');

    // Clear in-memory storage
    console.log('🔄 Clearing in-memory watch entries...');
    clearAllWatchEntries();
    console.log('✅ In-memory watch entries cleared');

    // Clear database entries
    console.log('🔄 Clearing database watch entries...');
    const result = await StockToWatchForLimit.deleteMany({});
    console.log(`✅ Database watch entries cleared: ${result.deletedCount} entries deleted`);

    console.log('✅ All watch entries cleared successfully!');
    process.exit(0);
  } catch (error: any) {
    console.error('❌ Error clearing watch list:', error);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
    console.log('🔌 Disconnected from database');
  }
}

clearWatchList();

