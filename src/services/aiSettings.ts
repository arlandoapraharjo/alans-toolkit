export type AIProvider = 'gemini' | 'openai' | 'claude';
export type StorageMode = 'local' | 'session';

export interface AISettings {
  provider: AIProvider;
  apiKey: string;
  model: string;
  storageMode: StorageMode;
}

const STORAGE_KEY = 'oc_todo_ai_settings_v2';
const LEGACY_STORAGE_KEY = 'focusflow_ai_settings_v1';
const CIPHER_SALT = 0x5a; // Obfuscation XOR mask, not encryption; any same-origin script can reverse it.
const PROVIDERS: readonly AIProvider[] = ['gemini', 'openai', 'claude'];
const MODEL_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._:-]{0,63}$/;

// Obfuscate credentials in client-side storage (fail closed on error).
export function obfuscate(text: string): string {
  if (!text) return '';
  try {
    const bytes = new TextEncoder().encode(text);
    const xored = Array.from(bytes, b => String.fromCharCode(b ^ CIPHER_SALT)).join('');
    return btoa(xored);
  } catch {
    return '';
  }
}

function deobfuscate(encoded: string): string {
  if (!encoded) return '';
  try {
    const decoded = atob(encoded);
    const bytes = Uint8Array.from(decoded, c => c.charCodeAt(0) ^ CIPHER_SALT);
    return new TextDecoder().decode(bytes);
  } catch {
    return '';
  }
}

export const DEFAULT_MODELS: Record<AIProvider, string> = {
  gemini: 'gemini-3.5-flash-lite',
  openai: 'gpt-6-luna',
  claude: 'claude-haiku-5-5',
};

export function normalizeProvider(value: unknown): AIProvider {
  return PROVIDERS.find(provider => provider === value) ?? 'gemini';
}

export function normalizeModel(value: unknown, provider: AIProvider): string {
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (MODEL_PATTERN.test(trimmed)) return trimmed;
  }
  return DEFAULT_MODELS[provider];
}

function asRecord(raw: string): Record<string, unknown> {
  const parsed: unknown = JSON.parse(raw);
  return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
    ? (parsed as Record<string, unknown>)
    : {};
}

function parseStoredSettings(raw: string, storageMode: StorageMode): AISettings {
  const obj = asRecord(raw);
  const provider = normalizeProvider(obj.provider);
  const encoded =
    typeof obj.secKey === 'string' && obj.secKey
      ? obj.secKey
      : typeof obj.apiKey === 'string'
        ? obj.apiKey
        : '';
  return {
    provider,
    apiKey: deobfuscate(encoded),
    model: normalizeModel(obj.model, provider),
    storageMode,
  };
}

export function getAISettings(): AISettings {
  // Check sessionStorage first (session-only keys take priority)
  try {
    const sessionRaw = sessionStorage.getItem(STORAGE_KEY);
    if (sessionRaw) return parseStoredSettings(sessionRaw, 'session');
  } catch (e) {
    console.warn('Could not read session AI settings:', e);
  }

  // Then check localStorage
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return parseStoredSettings(raw, 'local');

    // Check legacy key for migration
    const legacyRaw = localStorage.getItem(LEGACY_STORAGE_KEY);
    if (legacyRaw) {
      const obj = asRecord(legacyRaw);
      localStorage.removeItem(LEGACY_STORAGE_KEY);
      const provider = normalizeProvider(obj.provider);
      const migrated: AISettings = {
        provider,
        apiKey: typeof obj.apiKey === 'string' ? obj.apiKey : '',
        model: normalizeModel(obj.model, provider),
        storageMode: 'local',
      };
      saveAISettings(migrated);
      return migrated;
    }
  } catch (e) {
    console.warn('Could not read local AI settings:', e);
  }

  return {
    provider: 'gemini',
    apiKey: '',
    model: DEFAULT_MODELS.gemini,
    storageMode: 'session',
  };
}

export function saveAISettings(settings: AISettings): void {
  try {
    const provider = normalizeProvider(settings.provider);
    const payload = {
      provider,
      model: normalizeModel(settings.model, provider),
      storageMode: settings.storageMode,
      secKey: obfuscate(settings.apiKey.trim()),
    };

    if (settings.storageMode === 'session') {
      // Save only in sessionStorage, purge from localStorage
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
      localStorage.removeItem(STORAGE_KEY);
      localStorage.removeItem(LEGACY_STORAGE_KEY);
    } else {
      // Save in localStorage, purge from sessionStorage
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
      sessionStorage.removeItem(STORAGE_KEY);
      localStorage.removeItem(LEGACY_STORAGE_KEY);
    }
  } catch (e) {
    console.error('Failed to securely store AI settings:', e);
  }
}

export function clearAllAISettings(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(LEGACY_STORAGE_KEY);
    sessionStorage.removeItem(STORAGE_KEY);
  } catch (e) {
    console.error('Failed to clear stored AI settings:', e);
  }
}
