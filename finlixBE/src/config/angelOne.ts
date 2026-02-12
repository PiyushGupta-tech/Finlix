// AngelOne WebSocket Configuration
// Based on official SDK: https://github.com/angel-one/smartapi-javascript
export const angelOneConfig = {
  // WebSocket URL for AngelOne SmartAPI (Old WebSocket)
  wsUrl: process.env.ANGELONE_WS_URL || 'wss://smartapisocket.angelone.in/smart-stream',
  
  // API Key (required for new WebSocket)
  apiKey: process.env.ANGELONE_API_KEY || '',
  
  // WebSocket Configuration
  websocket: {
    heartbeatInterval: parseInt(process.env.ANGELONE_WS_HEARTBEAT || '30000'), // 30 seconds
    reconnectInterval: parseInt(process.env.ANGELONE_WS_RECONNECT || '5000'), // 5 seconds
    maxReconnectAttempts: parseInt(process.env.ANGELONE_WS_MAX_RECONNECT || '5'),
    subscriptionTimeout: parseInt(process.env.ANGELONE_WS_SUBSCRIPTION_TIMEOUT || '10000'), // 10 seconds
  },
} as const;


