export const THEME_STORAGE_KEY = 'lee_chat_theme';

export function resolveTheme() {
  return 'light';
}

export function applyTheme() {
  if (typeof document !== 'undefined') {
    document.documentElement.setAttribute('data-theme', 'light');
    document.documentElement.classList.remove('dark');
  }
  try {
    localStorage.setItem(THEME_STORAGE_KEY, 'light');
  } catch {
    // Ignore storage errors
  }
  return 'light';
}

export function getSavedThemePreference() {
  return 'light';
}
