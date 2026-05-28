/**
 * TimerEngineBridge — mounts the useTimerEngine hook inside TimerProvider.
 * Renders nothing; exists only to connect the pure-JS engine to React context.
 */

import { useTimerEngine } from '@/hooks/useTimerEngine';

export function TimerEngineBridge() {
  useTimerEngine();
  return null;
}
