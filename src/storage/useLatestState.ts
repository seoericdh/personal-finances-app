import { useCallback, useRef, useState } from "react";

export function useLatestState<Value>(initial: Value) {
  const [value, setValue] = useState(initial);
  const latest = useRef(initial);
  const update = useCallback((change: (current: Value) => Value) => {
    latest.current = change(latest.current);
    setValue(latest.current);
  }, []);
  return [value, update, latest] as const;
}
