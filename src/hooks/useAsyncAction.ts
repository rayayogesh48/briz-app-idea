import { useCallback, useEffect, useRef, useState } from 'react';

export type AsyncActionState = 'idle' | 'loading' | 'success' | 'error';

export interface UseAsyncActionOptions {
  /** How long the success / error state stays visible before returning to idle. */
  resetAfterMs?: number;
  /** Called with the rejection reason. Errors are logged when omitted. */
  onError?: (error: unknown) => void;
}

export interface AsyncAction {
  state: AsyncActionState;
  /** Invokes the handler. Calls made while a previous one is pending are ignored. */
  run: () => void;
}

function isPromise(value: unknown): value is Promise<unknown> {
  return typeof value === 'object' && value !== null && 'then' in value;
}

/**
 * Tracks the lifecycle of a possibly-async press handler so a control can show
 * loading / success / error feedback and reject duplicate submissions.
 */
export function useAsyncAction(
  handler: (() => void | Promise<void>) | undefined,
  { resetAfterMs = 1500, onError }: UseAsyncActionOptions = {},
): AsyncAction {
  const [state, setState] = useState<AsyncActionState>('idle');
  const inFlight = useRef(false);
  const mounted = useRef(true);
  const resetTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      if (resetTimer.current) clearTimeout(resetTimer.current);
    };
  }, []);

  const settle = useCallback(
    (next: 'success' | 'error') => {
      inFlight.current = false;
      if (!mounted.current) return;
      setState(next);
      resetTimer.current = setTimeout(() => {
        if (mounted.current) setState('idle');
      }, resetAfterMs);
    },
    [resetAfterMs],
  );

  const run = useCallback(() => {
    if (!handler || inFlight.current) return;
    if (resetTimer.current) clearTimeout(resetTimer.current);

    const result = handler();
    if (!isPromise(result)) return;

    inFlight.current = true;
    setState('loading');
    result.then(
      () => settle('success'),
      (error: unknown) => {
        if (onError) onError(error);
        else console.error('[chat-ui] Action failed', error);
        settle('error');
      },
    );
  }, [handler, onError, settle]);

  return { state, run };
}
