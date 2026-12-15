import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getAISettings } from './aiSettings';
import {
  maskSensitiveInfo,
  parseTasksFromText,
  parseWithLocalHeuristics,
  sanitizeRawInput,
} from './aiParser';

vi.mock('./aiSettings', () => ({
  DEFAULT_MODELS: { gemini: 'gemini-test', openai: 'openai-test', claude: 'claude-test' },
  getAISettings: vi.fn(),
}));

const settings = vi.mocked(getAISettings);

const okResponse = (body: unknown) => ({
  ok: true,
  status: 200,
  json: async () => body,
  text: async () => '',
});

beforeEach(() => {
  settings.mockReturnValue({
    provider: 'gemini',
    apiKey: '',
    model: 'gemini-test',
    storageMode: 'session',
  });
  vi.unstubAllGlobals();
});

describe('sanitizeRawInput', () => {
  it('caps length at 4000 characters', () => {
    expect(sanitizeRawInput('a'.repeat(5000))).toHaveLength(4000);
  });

  it('strips null bytes and bidi overrides but keeps whitespace', () => {
    expect(sanitizeRawInput('a\x00b\nc\td\u202Ed')).toBe('ab\nc\tdd');
  });

  it('trims and handles empty input', () => {
    expect(sanitizeRawInput('  hi  ')).toBe('hi');
    expect(sanitizeRawInput('')).toBe('');
  });
});

describe('maskSensitiveInfo', () => {
  it('redacts the active key and common key formats', () => {
    const key = 'sk-ant-super-secret-key-value';
    const message = `failed for ${key} and AIza${'a'.repeat(35)} and sk-proj-${'b'.repeat(20)} and sk-svcacct-${'c'.repeat(20)} and sk-ant-api03-${'d'.repeat(20)} and Bearer abc.def`;
    const masked = maskSensitiveInfo(message, key);
    expect(masked).not.toContain(key);
    expect(masked).not.toContain('AIzaaaaa');
    expect(masked).not.toContain('sk-proj-');
    expect(masked).not.toContain('sk-svcacct-');
    expect(masked).not.toContain('sk-ant-api03-');
    expect(masked).not.toContain('abc.def');
    expect(masked).toContain('[REDACTED_API_KEY]');
  });
});

describe('parseWithLocalHeuristics', () => {
  it('does not split hyphenated words', () => {
    const tasks = parseWithLocalHeuristics('follow-up email with the client');
    expect(tasks).toHaveLength(1);
    expect(tasks[0]?.title).toBe('Follow-up email with the client');
  });

  it('does not corrupt "metadata:" titles', () => {
    const tasks = parseWithLocalHeuristics('Check metadata: owner field');
    expect(tasks[0]?.title).toBe('Check metadata: owner field');
  });

  it('keeps data: and javascript: text intact', () => {
    expect(parseWithLocalHeuristics('Read data: schema notes')[0]?.title).toContain('data:');
    expect(parseWithLocalHeuristics('Explain javascript: basics briefly')[0]?.title).toContain(
      'javascript:'
    );
  });

  it('splits newlines, list markers, semicolons, and sentences', () => {
    const tasks = parseWithLocalHeuristics('- Buy milk\n- Call mom\n1. Ship it');
    expect(tasks.map(t => t.title)).toEqual(['Buy milk', 'Call mom', 'Ship it']);

    expect(parseWithLocalHeuristics('Buy milk; Call mom')).toHaveLength(2);
    expect(parseWithLocalHeuristics('Call mom. Buy milk.')).toHaveLength(2);
    expect(parseWithLocalHeuristics('• Water plants\n• Fold laundry')).toHaveLength(2);
  });

  it('extracts estimates, priority, and category without inventing an estimate', () => {
    const [task] = parseWithLocalHeuristics('Urgent fix the API bug 1h');
    expect(task?.estimatedTime).toBe('1h');
    expect(task?.priority).toBe('high');
    expect(task?.category).toBe('Urgent');
    expect(task?.title).not.toContain('1h');

    const [noEst] = parseWithLocalHeuristics('Buy milk');
    expect(noEst?.estimatedTime).toBeUndefined();
  });

  it('ignores fragments of three characters or fewer', () => {
    expect(parseWithLocalHeuristics('ok')).toEqual([]);
  });

  it('extracts dueDate for today, tomorrow, besok, lusa, and weekday names', () => {
    vi.useFakeTimers();
    try {
      // Monday 2026-03-02
      vi.setSystemTime(new Date(2026, 2, 2, 10, 0, 0));

      expect(parseWithLocalHeuristics('Submit report today')[0]?.dueDate).toBe('2026-03-02');
      expect(parseWithLocalHeuristics('Buy milk tomorrow')[0]?.dueDate).toBe('2026-03-03');
      expect(parseWithLocalHeuristics('Kirim laporan besok')[0]?.dueDate).toBe('2026-03-03');
      expect(parseWithLocalHeuristics('Meeting lusa')[0]?.dueDate).toBe('2026-03-04');
      expect(parseWithLocalHeuristics('Deploy on Friday')[0]?.dueDate).toBe('2026-03-06');
      expect(parseWithLocalHeuristics('Sync next Monday')[0]?.dueDate).toBe('2026-03-09');
    } finally {
      vi.useRealTimers();
    }
  });
});

describe('parseTasksFromText', () => {
  it('uses the offline parser without a key and reports local source', async () => {
    const result = await parseTasksFromText('Buy milk');
    expect(result.source).toBe('local');
    expect(result.warning).toBeUndefined();
    expect(result.tasks[0]?.title).toBe('Buy milk');
  });

  it('returns AI tasks and reports the AI source', async () => {
    settings.mockReturnValue({
      provider: 'openai',
      apiKey: 'sk-test-key',
      model: 'openai-test',
      storageMode: 'session',
    });
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        okResponse({
          choices: [
            {
              message: {
                content: JSON.stringify([
                  { title: 'AI task', priority: 'high', category: 'Work', estimatedTime: '30m' },
                ]),
              },
            },
          ],
        })
      )
    );

    const result = await parseTasksFromText('Do the thing');
    expect(result.source).toBe('ai');
    expect(result.warning).toBeUndefined();
    expect(result.tasks[0]).toMatchObject({ title: 'AI task', priority: 'high', category: 'Work' });
  });

  it('warns with the status and falls back when the provider rejects the request', async () => {
    settings.mockReturnValue({
      provider: 'gemini',
      apiKey: 'sk-secret-key-1234567890',
      model: 'gemini-test',
      storageMode: 'session',
    });
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        status: 401,
        json: async () => ({}),
        text: async () => 'unauthorized sk-secret-key-1234567890',
      })
    );

    const result = await parseTasksFromText('Buy milk');
    expect(result.source).toBe('local');
    expect(result.warning).toContain('(401)');
    expect(result.warning).not.toContain('sk-secret');
    expect(result.tasks[0]?.title).toBe('Buy milk');
  });

  it('sends the Claude browser-access header and forced tool call', async () => {
    settings.mockReturnValue({
      provider: 'claude',
      apiKey: 'sk-ant-test',
      model: 'claude-test',
      storageMode: 'session',
    });
    const fetchMock = vi.fn().mockResolvedValue(
      okResponse({
        content: [
          {
            type: 'tool_use',
            name: 'emit_tasks',
            input: {
              tasks: [
                {
                  title: 'Claude task',
                  priority: 'medium',
                  category: 'Work',
                  estimatedTime: '30m',
                  dueDate: '2026-03-05',
                  notes: 'from sprint',
                },
              ],
            },
          },
        ],
      })
    );
    vi.stubGlobal('fetch', fetchMock);

    const result = await parseTasksFromText('Plan the sprint');
    expect(result.source).toBe('ai');
    expect(result.tasks[0]).toMatchObject({
      title: 'Claude task',
      category: 'Work',
      dueDate: '2026-03-05',
      notes: 'from sprint',
    });
    const [, init] = fetchMock.mock.calls[0]!;
    expect(init.headers).toMatchObject({
      'anthropic-dangerous-direct-browser-access': 'true',
      'x-api-key': 'sk-ant-test',
    });
    const body = JSON.parse(init.body);
    expect(body.model).toBe('claude-test');
    expect(body.tool_choice).toEqual({ type: 'tool', name: 'emit_tasks' });
    expect(body.tools[0].name).toBe('emit_tasks');
  });

  it('sends structured output schemas for Gemini and OpenAI', async () => {
    settings.mockReturnValue({
      provider: 'gemini',
      apiKey: 'key',
      model: 'gemini-test',
      storageMode: 'session',
    });
    const geminiFetch = vi.fn().mockResolvedValue(
      okResponse({
        candidates: [
          { content: { parts: [{ text: JSON.stringify({ tasks: [{ title: 'Gem task' }] }) }] } },
        ],
      })
    );
    vi.stubGlobal('fetch', geminiFetch);
    await parseTasksFromText('Gem task');
    const geminiBody = JSON.parse(geminiFetch.mock.calls[0]?.[1].body);
    expect(geminiBody.generationConfig.responseSchema).toBeDefined();

    settings.mockReturnValue({
      provider: 'openai',
      apiKey: 'key',
      model: 'openai-test',
      storageMode: 'session',
    });
    const openaiFetch = vi.fn().mockResolvedValue(
      okResponse({
        choices: [{ message: { content: JSON.stringify({ tasks: [{ title: 'OAI task' }] }) } }],
      })
    );
    vi.stubGlobal('fetch', openaiFetch);
    await parseTasksFromText('OAI task');
    const openaiBody = JSON.parse(openaiFetch.mock.calls[0]?.[1].body);
    expect(openaiBody.response_format).toMatchObject({
      type: 'json_schema',
      json_schema: { strict: true },
    });
  });

  it('strips tags from AI titles and sorts by priority', async () => {
    settings.mockReturnValue({
      provider: 'gemini',
      apiKey: 'key',
      model: 'gemini-test',
      storageMode: 'session',
    });
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        okResponse({
          candidates: [
            {
              content: {
                parts: [
                  {
                    text: JSON.stringify([
                      { title: '<b>Low</b> task', priority: 'low' },
                      { title: 'High task', priority: 'high', category: 'work' },
                    ]),
                  },
                ],
              },
            },
          ],
        })
      )
    );

    const result = await parseTasksFromText('Tasks');
    expect(result.source).toBe('ai');
    expect(result.tasks.map(t => t.title)).toEqual(['High task', 'Low task']);
    expect(result.tasks[0]?.category).toBe('Work');
  });

  it('validates AI due dates and sanitizes notes', async () => {
    settings.mockReturnValue({
      provider: 'gemini',
      apiKey: 'key',
      model: 'gemini-test',
      storageMode: 'session',
    });
    const payload = [
      { title: 'Ship', dueDate: '02/30/2026', notes: '<b>context</b>' },
      { title: 'Call', dueDate: 'tomorrow', notes: '' },
      { title: 'Pay', dueDate: '2026-03-01' },
    ];
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        okResponse({ candidates: [{ content: { parts: [{ text: JSON.stringify(payload) }] } }] })
      )
    );

    const result = await parseTasksFromText('tasks');
    const byTitle = Object.fromEntries(result.tasks.map(t => [t.title, t]));
    expect(byTitle.Ship?.dueDate).toBeUndefined();
    expect(byTitle.Ship?.notes).toBe('context');
    expect(byTitle.Call?.dueDate).toBeUndefined();
    expect(byTitle.Call?.notes).toBeUndefined();
    expect(byTitle.Pay?.dueDate).toBe('2026-03-01');
  });

  it('caps AI-returned tasks at 50 items', async () => {
    settings.mockReturnValue({
      provider: 'gemini',
      apiKey: 'key',
      model: 'gemini-test',
      storageMode: 'session',
    });
    const many = Array.from({ length: 65 }, (_, i) => ({ title: `Task ${i}` }));
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        okResponse({ candidates: [{ content: { parts: [{ text: JSON.stringify(many) }] } }] })
      )
    );

    const result = await parseTasksFromText('tasks');
    expect(result.tasks).toHaveLength(50);
  });

  it('falls back with a warning when AI output is not valid JSON', async () => {    settings.mockReturnValue({
      provider: 'gemini',
      apiKey: 'key',
      model: 'gemini-test',
      storageMode: 'session',
    });
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        okResponse({ candidates: [{ content: { parts: [{ text: 'not json' }] } }] })
      )
    );

    const result = await parseTasksFromText('Buy milk');
    expect(result.source).toBe('local');
    expect(result.warning).toBeDefined();
    expect(result.tasks[0]?.title).toBe('Buy milk');
  });

  it('falls back with a warning on network failure', async () => {
    settings.mockReturnValue({
      provider: 'gemini',
      apiKey: 'key',
      model: 'gemini-test',
      storageMode: 'session',
    });
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')));

    const result = await parseTasksFromText('Buy milk');
    expect(result.source).toBe('local');
    expect(result.warning).toMatch(/AI request failed/);
  });

  it('reports 429 status codes', async () => {
    settings.mockReturnValue({
      provider: 'openai',
      apiKey: 'key',
      model: 'openai-test',
      storageMode: 'session',
    });
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        status: 429,
        json: async () => ({}),
        text: async () => 'rate limited',
      })
    );

    const result = await parseTasksFromText('Buy milk');
    expect(result.warning).toContain('(429)');
  });

  it('warns when a provider returns no content', async () => {
    settings.mockReturnValue({
      provider: 'openai',
      apiKey: 'key',
      model: 'openai-test',
      storageMode: 'session',
    });
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(okResponse({ choices: [{ message: {} }] })));

    const result = await parseTasksFromText('Buy milk');
    expect(result.source).toBe('local');
    expect(result.warning).toBeDefined();
  });

  it('returns an empty local result for blank input without calling fetch', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);

    const result = await parseTasksFromText('   ');
    expect(result).toEqual({ tasks: [], source: 'local' });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('throws AbortError when cancelled by the caller', async () => {
    settings.mockReturnValue({
      provider: 'openai',
      apiKey: 'key',
      model: 'openai-test',
      storageMode: 'session',
    });
    const controller = new AbortController();
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation((_url: string, init?: RequestInit) => {
        return new Promise((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => {
            reject(new DOMException('Aborted', 'AbortError'));
          });
        });
      })
    );

    const promise = parseTasksFromText('Buy milk', { signal: controller.signal });
    controller.abort();
    await expect(promise).rejects.toMatchObject({ name: 'AbortError' });
  });

  it('falls back with a timeout warning after 20s', async () => {
    vi.useFakeTimers();
    try {
      settings.mockReturnValue({
        provider: 'openai',
        apiKey: 'key',
        model: 'openai-test',
        storageMode: 'session',
      });
      vi.stubGlobal(
        'fetch',
        vi.fn().mockImplementation((_url: string, init?: RequestInit) => {
          return new Promise((_resolve, reject) => {
            init?.signal?.addEventListener('abort', () => {
              reject(new DOMException('Aborted', 'AbortError'));
            });
          });
        })
      );

      const promise = parseTasksFromText('Buy milk');
      await vi.advanceTimersByTimeAsync(20_000);
      const result = await promise;
      expect(result.source).toBe('local');
      expect(result.warning).toContain('timed out');
      expect(result.tasks[0]?.title).toBe('Buy milk');
    } finally {
      vi.useRealTimers();
    }
  });
});
