/**
 * Theme Context and Provider.
 *
 * Manages light/dark/system theme mode and exposes the current MD3 color
 * palette to the entire app. Persists the user's preference to the settings
 * table so it survives restarts.
 */

import React, { createContext, useContext, useState, useCallback, useEffect, useRef, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';
import { getTheme, type MD3Colors } from './index';

// ============================================================================
// Types
// ============================================================================

export type ThemeMode = 'light' | 'dark' | 'system';

export interface ThemeContextValue {
  mode: ThemeMode;
  setMode: (mode: ThemeMode) => void;
  isDark: boolean;
  colors: MD3Colors;
}

// ============================================================================
// Helpers
// ============================================================================

const SETTINGS_DB_NAME = 'syncodo.db';
const SETTINGS_KEY = 'theme_mode';

function isValidMode(v: string): v is ThemeMode {
  return v === 'light' || v === 'dark' || v === 'system';
}

// ============================================================================
// Context
// ============================================================================

const ThemeContext = createContext<ThemeContextValue | null>(null);

// ============================================================================
// Provider
// ============================================================================

export function ThemeProvider({ children }: { children: ReactNode }) {
  const systemScheme = useColorScheme();
  const [mode, setModeState] = useState<ThemeMode>('dark');
  const [loaded, setLoaded] = useState(false);
  const initRef = useRef(false);

  // Load saved theme preference from DB on mount
  useEffect(() => {
    if (initRef.current) return;
    initRef.current = true;

    (async () => {
      try {
        const { initDatabase } = require('@/storage/database');
        const { SettingsRepository } = require('@/storage/repositories/settings.repo');
        const db = await initDatabase(SETTINGS_DB_NAME);
        const settingsRepo = new SettingsRepository(db);
        const saved = await settingsRepo.get(SETTINGS_KEY);
        if (saved && isValidMode(saved)) {
          setModeState(saved);
        }
      } catch {
        // DB not available yet (first launch), use default dark
      }
      setLoaded(true);
    })();
  }, []);

  const isDark = (() => {
    if (mode === 'system') return systemScheme === 'dark';
    return mode === 'dark';
  })();

  const colors = getTheme(isDark);

  const setMode = useCallback((newMode: ThemeMode) => {
    setModeState(newMode);
    // Persist to DB
    (async () => {
      try {
        const { initDatabase } = require('@/storage/database');
        const { SettingsRepository } = require('@/storage/repositories/settings.repo');
        const db = await initDatabase(SETTINGS_DB_NAME);
        const settingsRepo = new SettingsRepository(db);
        await settingsRepo.set(SETTINGS_KEY, newMode);
      } catch {
        // Silently fail — the mode is already applied in memory
      }
    })();
  }, []);

  const value: ThemeContextValue = { mode, setMode, isDark, colors };

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

// ============================================================================
// Hook
// ============================================================================

export function useTheme(): ThemeContextValue {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
}
