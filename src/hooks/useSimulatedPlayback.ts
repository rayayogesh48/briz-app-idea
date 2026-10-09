import { useCallback, useEffect, useState } from 'react';

export const PLAYBACK_RATES = [1, 1.5, 2] as const;
export type PlaybackRate = (typeof PLAYBACK_RATES)[number];

export interface PlaybackState {
  isPlaying: boolean;
  positionSeconds: number;
  rate: PlaybackRate;
}

const TICK_MS = 100;

export const initialPlaybackState: PlaybackState = { isPlaying: false, positionSeconds: 0, rate: 1 };

/** Advances playback by `elapsedMs` of wall-clock time; stops and rewinds at the end. */
export function advancePlayback(state: PlaybackState, elapsedMs: number, durationSeconds: number): PlaybackState {
  if (!state.isPlaying) return state;
  const next = state.positionSeconds + (elapsedMs / 1000) * state.rate;
  return next >= durationSeconds
    ? { ...state, isPlaying: false, positionSeconds: 0 }
    : { ...state, positionSeconds: next };
}

export function nextPlaybackRate(rate: PlaybackRate): PlaybackRate {
  const index = PLAYBACK_RATES.indexOf(rate);
  return PLAYBACK_RATES[(index + 1) % PLAYBACK_RATES.length] ?? 1;
}

export interface SimulatedPlayback extends PlaybackState {
  /** 0–1 */
  progress: number;
  toggle: () => void;
  cycleRate: () => void;
}

/**
 * Local stand-in for a media player: a timer that moves a playhead. It produces
 * no sound or video — wire a real player to the same UI props in production.
 */
export function useSimulatedPlayback(durationSeconds: number): SimulatedPlayback {
  const [state, setState] = useState<PlaybackState>(initialPlaybackState);

  useEffect(() => {
    if (!state.isPlaying) return;
    const timer = setInterval(() => {
      setState((current) => advancePlayback(current, TICK_MS, durationSeconds));
    }, TICK_MS);
    return () => clearInterval(timer);
  }, [state.isPlaying, durationSeconds]);

  const toggle = useCallback(() => {
    setState((current) => ({ ...current, isPlaying: !current.isPlaying }));
  }, []);

  const cycleRate = useCallback(() => {
    setState((current) => ({ ...current, rate: nextPlaybackRate(current.rate) }));
  }, []);

  const progress = durationSeconds > 0 ? Math.min(1, state.positionSeconds / durationSeconds) : 0;

  return { ...state, progress, toggle, cycleRate };
}
