export type WordWrapMode = "on" | "off";

export interface EditorSettings {
  fontSize: number;
  tabSize: number;
  wordWrap: WordWrapMode;
  minimap: boolean;
  aiAutocompleteEnabled: boolean;
}

export const EDITOR_SETTINGS_STORAGE_KEY = "vibecode-editor-settings";

export const DEFAULT_EDITOR_SETTINGS: EditorSettings = {
  fontSize: 14,
  tabSize: 2,
  wordWrap: "on",
  minimap: true,
  aiAutocompleteEnabled: true,
};

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem?(key: string): void;
}

function clampInt(value: unknown, min: number, max: number, fallback: number): number {
  const num = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, Math.round(num)));
}

export function normalizeEditorSettings(raw: Partial<EditorSettings> | null | undefined): EditorSettings {
  if (!raw || typeof raw !== "object") {
    return { ...DEFAULT_EDITOR_SETTINGS };
  }

  return {
    fontSize: clampInt(raw.fontSize, 10, 24, DEFAULT_EDITOR_SETTINGS.fontSize),
    tabSize: clampInt(raw.tabSize, 2, 8, DEFAULT_EDITOR_SETTINGS.tabSize),
    wordWrap: raw.wordWrap === "off" ? "off" : "on",
    minimap: typeof raw.minimap === "boolean" ? raw.minimap : DEFAULT_EDITOR_SETTINGS.minimap,
    aiAutocompleteEnabled:
      typeof raw.aiAutocompleteEnabled === "boolean"
        ? raw.aiAutocompleteEnabled
        : DEFAULT_EDITOR_SETTINGS.aiAutocompleteEnabled,
  };
}

function resolveStorage(storage?: StorageLike | null): StorageLike | null {
  if (storage) return storage;
  if (typeof window !== "undefined" && window.localStorage) {
    return window.localStorage;
  }
  return null;
}

export function loadEditorSettings(storage?: StorageLike | null): EditorSettings {
  const target = resolveStorage(storage);
  if (!target) return { ...DEFAULT_EDITOR_SETTINGS };

  try {
    const raw = target.getItem(EDITOR_SETTINGS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_EDITOR_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<EditorSettings>;
    return normalizeEditorSettings(parsed);
  } catch {
    return { ...DEFAULT_EDITOR_SETTINGS };
  }
}

export function saveEditorSettings(
  settings: Partial<EditorSettings>,
  storage?: StorageLike | null
): EditorSettings {
  const normalized = normalizeEditorSettings({
    ...loadEditorSettings(storage),
    ...settings,
  });
  const target = resolveStorage(storage);
  if (target) {
    try {
      target.setItem(EDITOR_SETTINGS_STORAGE_KEY, JSON.stringify(normalized));
    } catch {
      // Ignore quota / private-mode storage errors
    }
  }
  return normalized;
}

export function resetEditorSettings(storage?: StorageLike | null): EditorSettings {
  const target = resolveStorage(storage);
  if (target) {
    try {
      if (target.removeItem) {
        target.removeItem(EDITOR_SETTINGS_STORAGE_KEY);
      } else {
        target.setItem(EDITOR_SETTINGS_STORAGE_KEY, JSON.stringify(DEFAULT_EDITOR_SETTINGS));
      }
    } catch {
      // Ignore storage errors
    }
  }
  return { ...DEFAULT_EDITOR_SETTINGS };
}
