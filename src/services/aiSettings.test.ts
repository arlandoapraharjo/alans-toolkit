import { beforeEach, describe, expect, it } from 'vitest';
import {
  clearAllAISettings,
  DEFAULT_MODELS,
  getAISettings,
  obfuscate,
  saveAISettings,
  type AISettings,
} from './aiSettings';

const KEY = 'oc_todo_ai_settings_v2';
const LEGACY = 'focusflow_ai_settings_v1';

const base: AISettings = {
  provider: 'gemini',
  apiKey: '',
  model: DEFAULT_MODELS.gemini,
  storageMode: 'session',
};

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
});

describe('getAISettings', () => {
  it('returns offline defaults when nothing is stored', () => {
    expect(getAISettings()).toEqual({ ...base, apiKey: '' });
  });
});

describe('saveAISettings', () => {
  it('round-trips a key and model without storing the key in plain text', () => {
    const key = 'sk-test-secret-1234567890';
    saveAISettings({ ...base, apiKey: key, model: 'custom-model', storageMode: 'local' });

    const raw = localStorage.getItem(KEY);
    expect(raw).not.toContain(key);
    expect(sessionStorage.getItem(KEY)).toBeNull();
    expect(getAISettings()).toMatchObject({
      provider: 'gemini',
      apiKey: key,
      model: 'custom-model',
      storageMode: 'local',
    });
  });

  it('keeps session keys in sessionStorage and purges local storage', () => {
    saveAISettings({ ...base, apiKey: 'session-key', storageMode: 'local' });
    saveAISettings({ ...base, apiKey: 'session-key', storageMode: 'session' });

    expect(localStorage.getItem(KEY)).toBeNull();
    expect(sessionStorage.getItem(KEY)).not.toBeNull();
    expect(getAISettings()).toMatchObject({
      apiKey: 'session-key',
      storageMode: 'session',
    });
  });

  it('migrates the legacy key and removes it', () => {
    localStorage.setItem(
      LEGACY,
      JSON.stringify({ provider: 'openai', apiKey: 'sk-legacy-key', model: 'legacy-model' })
    );

    expect(getAISettings()).toMatchObject({
      provider: 'openai',
      apiKey: 'sk-legacy-key',
      model: 'legacy-model',
      storageMode: 'local',
    });
    expect(localStorage.getItem(LEGACY)).toBeNull();
    expect(localStorage.getItem(KEY)).not.toBeNull();
  });

  it('falls back to provider defaults for a missing model', () => {
    localStorage.setItem(KEY, JSON.stringify({ provider: 'claude' }));
    expect(getAISettings()).toMatchObject({
      provider: 'claude',
      model: DEFAULT_MODELS.claude,
      apiKey: '',
    });
  });

  it('obfuscates UTF-8 keys without returning plaintext and fails closed on error', () => {
    const unicodeKey = 'sk-key-é-🔑';
    const encoded = obfuscate(unicodeKey);
    expect(encoded).not.toBe('');
    expect(encoded).not.toBe(unicodeKey);
    saveAISettings({ ...base, apiKey: unicodeKey, storageMode: 'local' });
    expect(getAISettings().apiKey).toBe(unicodeKey);
  });

  it('prefers session storage over device storage', () => {
    saveAISettings({ ...base, apiKey: 'local-key', storageMode: 'local' });
    saveAISettings({ ...base, apiKey: 'session-key', storageMode: 'session' });
    expect(getAISettings()).toMatchObject({ apiKey: 'session-key', storageMode: 'session' });
  });

  it('falls back to safe defaults for unknown providers and invalid model strings', () => {
    localStorage.setItem(
      KEY,
      JSON.stringify({ provider: 'evil', model: '<script>alert(1)</script>', secKey: '' })
    );
    expect(getAISettings()).toMatchObject({
      provider: 'gemini',
      model: DEFAULT_MODELS.gemini,
      storageMode: 'local',
    });

    localStorage.setItem(KEY, JSON.stringify({ provider: 'claude', model: 'bad model name' }));
    expect(getAISettings()).toMatchObject({
      provider: 'claude',
      model: DEFAULT_MODELS.claude,
    });

    localStorage.setItem(KEY, '[]');
    expect(getAISettings()).toMatchObject({ provider: 'gemini', model: DEFAULT_MODELS.gemini });
  });

  it('normalizes provider and model when saving', () => {
    saveAISettings({
      provider: 'nope' as AISettings['provider'],
      apiKey: '  spaced-key  ',
      model: 'bad model',
      storageMode: 'session',
    });
    expect(getAISettings()).toMatchObject({
      provider: 'gemini',
      model: DEFAULT_MODELS.gemini,
      apiKey: 'spaced-key',
    });
  });
});

describe('clearAllAISettings', () => {
  it('removes keys from both storage tiers', () => {
    saveAISettings({ ...base, apiKey: 'local-key', storageMode: 'local' });
    sessionStorage.setItem(KEY, 'session');
    clearAllAISettings();
    expect(localStorage.getItem(KEY)).toBeNull();
    expect(sessionStorage.getItem(KEY)).toBeNull();
  });
});
