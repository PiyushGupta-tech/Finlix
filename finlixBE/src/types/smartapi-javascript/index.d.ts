/**
 * Type declarations for smartapi-javascript
 * Since the official package doesn't have TypeScript types, we define them here
 */

declare module 'smartapi-javascript' {
  export interface WebSocketV2Config {
    jwttoken: string;
    apikey: string;
    clientcode: string;
    feedtype: string;
  }

  export interface SubscriptionRequest {
    correlationID: string;
    action: number; // 1 = subscribe, 0 = unsubscribe
    mode: number;   // 1 = LTP, 2 = Quote, 3 = Snap Quote
    exchangeType: number; // 1 = NSE_CM, 2 = NSE_FO, 3 = BSE_CM, etc.
    tokens: string[];
  }

  export interface TickData {
    token?: string | number;
    symbolToken?: string | number;
    exchange_token?: string | number;
    tk?: string | number;
    ltp?: string | number;
    lasttradedprice?: string | number;
    open?: string | number;
    o?: string | number;
    high?: string | number;
    h?: string | number;
    low?: string | number;
    l?: string | number;
    close?: string | number;
    c?: string | number;
    volume?: string | number;
    v?: string | number;
    [key: string]: any;
  }

  export interface ConnectionResponse {
    status?: string;
    message?: string;
    [key: string]: any;
  }

  export interface CloseEvent {
    code: number;
    reason?: string;
    [key: string]: any;
  }

  export class WebSocketV2 {
    constructor(config: WebSocketV2Config);
    
    /**
     * Connect to WebSocket
     */
    connect(): Promise<ConnectionResponse>;
    
    /**
     * Close WebSocket connection
     */
    close(): void;
    
    /**
     * Subscribe/Unsubscribe to market data
     */
    fetchData(request: SubscriptionRequest): void;
    
    /**
     * Event listener for tick data
     */
    on(event: 'tick', callback: (data: TickData) => void): void;
    
    /**
     * Event listener for errors
     */
    on(event: 'error', callback: (error: Error) => void): void;
    
    /**
     * Event listener for connection close
     */
    on(event: 'close', callback: (event: CloseEvent) => void): void;
    
    /**
     * Generic event listener
     */
    on(event: string, callback: (...args: any[]) => void): void;
  }

  export class SmartAPI {
    constructor(config: any);
    generateSession(clientCode: string, password: string, totp?: string): Promise<any>;
    getProfile(): Promise<any>;
    logout(): Promise<any>;
    getRMS(): Promise<any>;
    placeOrder(orderParams: any): Promise<any>;
    modifyOrder(orderParams: any): Promise<any>;
    cancelOrder(orderParams: any): Promise<any>;
    getOrderBook(): Promise<any>;
    getTradeBook(): Promise<any>;
    getPosition(): Promise<any>;
    getHolding(): Promise<any>;
    convertPosition(positionParams: any): Promise<any>;
    getCandleData(candleParams: any): Promise<any>;
    getLTP(params: any): Promise<any>;
    searchScrip(params: any): Promise<any>;
    [key: string]: any;
  }
}


