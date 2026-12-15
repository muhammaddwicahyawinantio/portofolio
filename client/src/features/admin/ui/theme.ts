import { useCallback, useState } from 'react';

export type AdminTheme = 'light' | 'dark';
export type AdminPalette = 'mono' | 'pastel' | 'ocean' | 'sage';

const THEME_KEY = 'admin-theme';
const PALETTE_KEY = 'admin-palette';

export function readAdminTheme(): AdminTheme {
  try {
    const raw = window.localStorage.getItem(THEME_KEY);
    return raw === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

export function writeAdminTheme(theme: AdminTheme) {
  try {
    window.localStorage.setItem(THEME_KEY, theme);
  } catch {
    // Ignore storage errors in restricted environments
  }
}

export function readAdminPalette(): AdminPalette {
  try {
    const raw = window.localStorage.getItem(PALETTE_KEY);
    if (raw === 'pastel' || raw === 'ocean' || raw === 'sage' || raw === 'mono') {
      return raw;
    }
    return 'mono';
  } catch {
    return 'mono';
  }
}

export function writeAdminPalette(palette: AdminPalette) {
  try {
    window.localStorage.setItem(PALETTE_KEY, palette);
  } catch {
    // Ignore storage errors in restricted environments
  }
}

export function useAdminTheme() {
  const [theme, setThemeState] = useState<AdminTheme>(() => readAdminTheme());
  const [palette, setPaletteState] = useState<AdminPalette>(() => readAdminPalette());

  const setTheme = useCallback((next: AdminTheme) => {
    setThemeState(next);
    writeAdminTheme(next);
  }, []);

  const toggleTheme = useCallback(() => {
    setThemeState((prev) => {
      const next: AdminTheme = prev === 'dark' ? 'light' : 'dark';
      writeAdminTheme(next);
      return next;
    });
  }, []);

  const setPalette = useCallback((next: AdminPalette) => {
    setPaletteState(next);
    writeAdminPalette(next);
  }, []);

  return { theme, palette, setTheme, toggleTheme, setPalette };
}
