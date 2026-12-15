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
const CIPHER_SALT = 0x5a; // Obfuscation XOR mask to prevent plaintext API key exposure

// Obfuscate sensitive credentials in client-side storage (fail closed on error).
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

export function getAISettings(): AISettings {
  // Check sessionStorage first (session-only keys take priority)
  try {
    const sessionRaw = sessionStorage.getItem(STORAGE_KEY);
    if (sessionRaw) {
      const parsed = JSON.parse(sessionRaw);
      return {
        provider: parsed.provider || 'gemini',
        apiKey: deobfuscate(parsed.secKey || parsed.apiKey || ''),
        model: parsed.model || DEFAULT_MODELS[parsed.provider as AIProvider] || DEFAULT_MODELS.gemini,
        storageMode: 'session',
      };
    }
  } catch (e) {
    console.warn('Could not read session AI settings:', e);
  }

  // Then check localStorage
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        provider: parsed.provider || 'gemini',
        apiKey: deobfuscate(parsed.secKey || parsed.apiKey || ''),
        model: parsed.model || DEFAULT_MODELS[parsed.provider as AIProvider] || DEFAULT_MODELS.gemini,
        storageMode: 'local',
      };
    }

    // Check legacy key for migration
    const legacyRaw = localStorage.getItem(LEGACY_STORAGE_KEY);
    if (legacyRaw) {
      const parsed = JSON.parse(legacyRaw);
      localStorage.removeItem(LEGACY_STORAGE_KEY);
      const migrated: AISettings = {
        provider: parsed.provider || 'gemini',
        apiKey: parsed.apiKey || '',
        model: parsed.model || DEFAULT_MODELS[parsed.provider as AIProvider] || DEFAULT_MODELS.gemini,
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
    const payload = {
      provider: settings.provider,
      model: settings.model,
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
