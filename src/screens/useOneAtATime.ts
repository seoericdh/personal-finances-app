import { useRef } from "react";

export function useOneAtATime() {
  const isRunning = useRef(false);
  return async (task: () => Promise<void>) => {
    if (isRunning.current) {
      return;
    }
    isRunning.current = true;
    try {
      await task();
    } finally {
      isRunning.current = false;
    }
  };
}
