/**
 * Timer Context and Provider
 *
 * The TimerProvider is the single piece of global state managed via
 * React Context + useReducer. It provides timer state, remaining time,
 * current task, and current phase to any component in the app.
 *
 * This is the only global state in the app (see DETAILED_DESIGN.md section 13.1).
 */

import React, { createContext, useContext, useReducer, useCallback, type ReactNode } from 'react';

// ============================================================================
// Types
// ============================================================================

export enum TimerState {
  IDLE = 'idle',
  RUNNING = 'running',
  PAUSED = 'paused',
  COMPLETED = 'completed',
}

export type TimerPhase = 'focus' | 'rest';

export interface TimerContextValue {
  /** Current timer state */
  timerState: TimerState;
  /** Remaining seconds */
  remaining: number;
  /** Total duration of current session in seconds */
  totalDuration: number;
  /** Current task ID (null when no task is active) */
  currentTaskId: string | null;
  /** Current task name for display */
  currentTaskName: string | null;
  /** Current phase (focus or rest) */
  currentPhase: TimerPhase;
  /** Start a focus timer for a task */
  startTimer: (taskId: string, taskName: string, durationSeconds: number) => void;
  /** Start a rest timer */
  startRest: (durationSeconds: number) => void;
  /** Pause the running timer */
  pauseTimer: () => void;
  /** Resume a paused timer */
  resumeTimer: () => void;
  /** Abandon/stop the current timer */
  abandonTimer: () => void;
  /** Update remaining time (called by timer engine tick) */
  tick: (remainingSeconds: number) => void;
  /** Mark timer as completed */
  complete: () => void;
}

// ============================================================================
// State and Actions
// ============================================================================

interface TimerStateData {
  timerState: TimerState;
  remaining: number;
  totalDuration: number;
  currentTaskId: string | null;
  currentTaskName: string | null;
  currentPhase: TimerPhase;
}

type TimerAction =
  | { type: 'START_FOCUS'; taskId: string; taskName: string; durationSeconds: number }
  | { type: 'START_REST'; durationSeconds: number }
  | { type: 'PAUSE' }
  | { type: 'RESUME'; remainingSeconds: number }
  | { type: 'ABANDON' }
  | { type: 'TICK'; remainingSeconds: number }
  | { type: 'COMPLETE' };

const initialState: TimerStateData = {
  timerState: TimerState.IDLE,
  remaining: 0,
  totalDuration: 0,
  currentTaskId: null,
  currentTaskName: null,
  currentPhase: 'focus',
};

function timerReducer(state: TimerStateData, action: TimerAction): TimerStateData {
  switch (action.type) {
    case 'START_FOCUS':
      return {
        timerState: TimerState.RUNNING,
        remaining: action.durationSeconds,
        totalDuration: action.durationSeconds,
        currentTaskId: action.taskId,
        currentTaskName: action.taskName,
        currentPhase: 'focus',
      };

    case 'START_REST':
      return {
        ...state,
        timerState: TimerState.RUNNING,
        remaining: action.durationSeconds,
        totalDuration: action.durationSeconds,
        currentPhase: 'rest',
      };

    case 'PAUSE':
      return {
        ...state,
        timerState: TimerState.PAUSED,
      };

    case 'RESUME':
      return {
        ...state,
        timerState: TimerState.RUNNING,
        remaining: action.remainingSeconds,
      };

    case 'ABANDON':
      return {
        ...initialState,
      };

    case 'TICK':
      if (action.remainingSeconds <= 0) {
        return {
          ...state,
          remaining: 0,
          timerState: TimerState.COMPLETED,
        };
      }
      return {
        ...state,
        remaining: action.remainingSeconds,
      };

    case 'COMPLETE':
      return {
        ...state,
        timerState: TimerState.COMPLETED,
        remaining: 0,
      };

    default:
      return state;
  }
}

// ============================================================================
// Context
// ============================================================================

const TimerContext = createContext<TimerContextValue | null>(null);

// ============================================================================
// Provider
// ============================================================================

interface TimerProviderProps {
  children: ReactNode;
}

export function TimerProvider({ children }: TimerProviderProps) {
  const [state, dispatch] = useReducer(timerReducer, initialState);

  const startTimer = useCallback(
    (taskId: string, taskName: string, durationSeconds: number) => {
      dispatch({ type: 'START_FOCUS', taskId, taskName, durationSeconds });
    },
    [],
  );

  const startRest = useCallback((durationSeconds: number) => {
    dispatch({ type: 'START_REST', durationSeconds });
  }, []);

  const pauseTimer = useCallback(() => {
    dispatch({ type: 'PAUSE' });
  }, []);

  const resumeTimer = useCallback(() => {
    dispatch({ type: 'RESUME', remainingSeconds: state.remaining });
  }, [state.remaining]);

  const abandonTimer = useCallback(() => {
    dispatch({ type: 'ABANDON' });
  }, []);

  const tick = useCallback((remainingSeconds: number) => {
    dispatch({ type: 'TICK', remainingSeconds });
  }, []);

  const complete = useCallback(() => {
    dispatch({ type: 'COMPLETE' });
  }, []);

  const value: TimerContextValue = {
    timerState: state.timerState,
    remaining: state.remaining,
    totalDuration: state.totalDuration,
    currentTaskId: state.currentTaskId,
    currentTaskName: state.currentTaskName,
    currentPhase: state.currentPhase,
    startTimer,
    startRest,
    pauseTimer,
    resumeTimer,
    abandonTimer,
    tick,
    complete,
  };

  return <TimerContext.Provider value={value}>{children}</TimerContext.Provider>;
}

// ============================================================================
// Hook
// ============================================================================

export function useTimer(): TimerContextValue {
  const context = useContext(TimerContext);
  if (!context) {
    throw new Error('useTimer must be used within a TimerProvider');
  }
  return context;
}
