"use client";

import { createContext, useContext, ReactNode } from "react";
import { useWebSocket, type UseWebSocketOptions, type UseWebSocketReturn } from "@/hooks/useWebSocket";

// Use type alias instead of empty interface
type WebSocketContextValue = UseWebSocketReturn;

const WebSocketContext = createContext<WebSocketContextValue | null>(null);

interface WebSocketProviderProps {
  children: ReactNode;
  userId: string;
  angelOneTokens?: UseWebSocketOptions["angelOneTokens"];
  autoConnect?: boolean;
  requireUserRoute?: boolean;
}

/**
 * WebSocket Provider - Manages a single WebSocket connection
 * Wrap your page/component tree with this provider to share the connection
 */
export function WebSocketProvider({
  children,
  userId,
  angelOneTokens,
  autoConnect = true,
  requireUserRoute = true,
}: WebSocketProviderProps) {

  const websocketState = useWebSocket({
    userId,
    angelOneTokens,
    autoConnect,
    requireUserRoute,
  });

  return (
    <WebSocketContext.Provider value={websocketState}>
      {children}
    </WebSocketContext.Provider>
  );
}

/**
 * Hook to access WebSocket connection from context
 * Use this instead of useWebSocket directly in child components
 */
export function useWebSocketContext(): WebSocketContextValue {
  const context = useContext(WebSocketContext);
  
  if (!context) {
    throw new Error("useWebSocketContext must be used within a WebSocketProvider");
  }
  
  return context;
}

