import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Returns `value` delayed by `delayMs`.
 *
 * `flush(next?)` sets `debounced` to `next` (or the current `value` if
 * omitted) right away and cancels the pending timer. On paste the new text is
 * not in state yet, so pass it: `setInput(text); flush(text);`.
 */
export function useDebouncedValue<T>(
	value: T,
	delayMs: number,
): { debounced: T; flush: (next?: T) => void } {
	const [debounced, setDebounced] = useState<T>(value);
	const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

	useEffect(() => {
		timeoutRef.current = setTimeout(() => setDebounced(value), delayMs);
		return () => {
			if (timeoutRef.current !== null) clearTimeout(timeoutRef.current);
		};
	}, [value, delayMs]);

	const flush = useCallback(
		(next?: T) => {
			if (timeoutRef.current !== null) clearTimeout(timeoutRef.current);
			setDebounced(next === undefined ? value : next);
		},
		[value],
	);

	return { debounced, flush };
}
