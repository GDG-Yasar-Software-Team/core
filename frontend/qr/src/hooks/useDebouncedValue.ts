import { useEffect, useState } from "react";

/**
 * Returns `value` delayed by `delayMs`, and a setter to skip the wait.
 */
export function useDebouncedValue<T>(
	value: T,
	delayMs: number,
): [T, (next: T) => void] {
	const [debounced, setDebounced] = useState(value);

	useEffect(() => {
		const timeout = setTimeout(() => setDebounced(value), delayMs);
		return () => clearTimeout(timeout);
	}, [value, delayMs]);

	return [debounced, setDebounced];
}
