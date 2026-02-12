import mongoose from 'mongoose';
import { config } from './index';
import { migrateHoldingsOrderTypeIndex } from '../models/Holding';

export const connectDatabase = async (): Promise<void> => {
  try {
    const mongoURI = config.database.mongoURI;
    
    await mongoose.connect(mongoURI);
    
    console.log('✅ MongoDB connected successfully');
    
    // Run migration for holdings orderType index
    await migrateHoldingsOrderTypeIndex();
    
    // Handle connection events
    mongoose.connection.on('error', (error) => {
      console.error('❌ MongoDB connection error:', error);
    });
    
    mongoose.connection.on('disconnected', () => {
      console.warn('⚠️ MongoDB disconnected');
    });
    
    mongoose.connection.on('reconnected', () => {
      console.log('🔄 MongoDB reconnected');
      // Run migration again on reconnect
      migrateHoldingsOrderTypeIndex().catch(console.error);
    });
    
  } catch (error) {
    console.error('❌ MongoDB connection failed:', error);
    process.exit(1);
  }
};

export const disconnectDatabase = async (): Promise<void> => {
  try {
    await mongoose.disconnect();
    console.log('✅ MongoDB disconnected successfully');
  } catch (error) {
    console.error('❌ Error disconnecting from MongoDB:', error);
  }
};
