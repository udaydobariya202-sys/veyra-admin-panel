import { useEffect, useRef, useState } from 'react';
import { backendConfig } from '@/src/services/apiClient';

export type RealtimeStatus = 'connected' | 'disconnected' | 'sandbox_idle';

interface UseRealtimeFeedOptions {
  onMessage?: (eventType: string, payload: unknown) => void;
}

/**
 * Connects to the existing VEYRA WebSocket infrastructure ONLY when VITE_WS_URL is configured.
 * Does not invent a fake backend WebSocket service.
 */
export function useRealtimeFeed({ onMessage }: UseRealtimeFeedOptions = {}) {
  const [status, setStatus] = useState<RealtimeStatus>(
    backendConfig.isRealtimeConfigured ? 'disconnected' : 'sandbox_idle'
  );
  const wsRef = useRef<WebSocket | null>(null);
  const onMessageRef = useRef(onMessage);
  onMessageRef.current = onMessage;

  useEffect(() => {
    if (!backendConfig.isRealtimeConfigured) {
      setStatus('sandbox_idle');
      return;
    }

    let closedByCleanup = false;
    const socket = new WebSocket(backendConfig.wsUrl);
    wsRef.current = socket;

    socket.onopen = () => {
      if (!closedByCleanup) setStatus('connected');
    };

    socket.onmessage = (event) => {
      try {
        const parsed = JSON.parse(event.data as string) as { type?: string; payload?: unknown };
        onMessageRef.current?.(parsed.type ?? 'update', parsed.payload);
      } catch {
        // Ignore malformed messages
      }
    };

    socket.onerror = () => {
      if (!closedByCleanup) setStatus('disconnected');
    };

    socket.onclose = () => {
      if (!closedByCleanup) setStatus('disconnected');
    };

    return () => {
      closedByCleanup = true;
      socket.close();
      wsRef.current = null;
    };
  }, []);

  return {
    status,
    isLiveSocketConfigured: backendConfig.isRealtimeConfigured,
  };
}
