import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_LOCAL_AI_CONFIG,
  askLocalAiTutor,
  normalizeOpenAiBaseUrl,
  parseLocalAiEnrichmentJson,
  testLocalAiConnection,
  validateLocalEndpointUrl,
} from './localAiClient';
import { buildStudyDocFromExtractedPages } from './localPdfParser';

test('validateLocalEndpointUrl allows http/https local URLs and rejects unsafe schemes', () => {
  const ok1 = validateLocalEndpointUrl('http://localhost:11434/');
  assert.equal(ok1.ok, true);
  if (ok1.ok) assert.equal(ok1.url, 'http://localhost:11434');

  const ok2 = validateLocalEndpointUrl('http://127.0.0.1:1234/v1/');
  assert.equal(ok2.ok, true);
  if (ok2.ok) assert.equal(ok2.url, 'http://127.0.0.1:1234/v1');

  assert.equal(validateLocalEndpointUrl('javascript:alert(1)').ok, false);
  assert.equal(validateLocalEndpointUrl('file:///etc/passwd').ok, false);
  assert.equal(validateLocalEndpointUrl('').ok, false);
});

test('normalizeOpenAiBaseUrl appends /v1 only when absent', () => {
  assert.equal(normalizeOpenAiBaseUrl('http://localhost:1234'), 'http://localhost:1234/v1');
  assert.equal(normalizeOpenAiBaseUrl('http://localhost:1234/v1'), 'http://localhost:1234/v1');
});

test('testLocalAiConnection discovers Ollama models cleanly via mocked fetch', async () => {
  const fakeFetch: typeof fetch = async () =>
    new Response(
      JSON.stringify({
        models: [{ name: 'qwen2.5-math:7b' }, { name: 'llama3.2:latest' }],
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } },
    );

  const res = await testLocalAiConnection(DEFAULT_LOCAL_AI_CONFIG, fakeFetch);
  assert.equal(res.ok, true);
  assert.deepEqual(res.models, ['qwen2.5-math:7b', 'llama3.2:latest']);
});

test('askLocalAiTutor sends grounded prompt to local Ollama endpoint and returns reply', async () => {
  const doc = buildStudyDocFromExtractedPages('Dynamics.pdf', [
    { pageNumber: 1, text: 'a = g * sin(30)\nNewton second law on incline.' },
  ]);

  let capturedBody = '';
  const fakeFetch: typeof fetch = async (_url, init) => {
    capturedBody = String(init?.body ?? '');
    return new Response(
      JSON.stringify({
        message: { content: 'Mass cancels because both gravity and friction scale with m.' },
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } },
    );
  };

  const reply = await askLocalAiTutor(
    {
      config: DEFAULT_LOCAL_AI_CONFIG,
      pdf: doc,
      example: doc.examples[0],
      studyMode: 'math',
      calculatorModel: 'Casio fx-991ES PLUS',
      liveParams: { angle: 30, friction: 0.15 },
      history: [],
      question: 'Why does mass cancel out?',
    },
    fakeFetch,
  );

  assert.match(reply, /Mass cancels/);
  assert.match(capturedBody, /Casio fx-991ES PLUS/);
  assert.match(capturedBody, /Dynamics\.pdf/);
});

test('parseLocalAiEnrichmentJson extracts valid JSON even from fenced markdown blocks', () => {
  const fenced = 'Here is the JSON:\n```json\n{"summary":"Kinematics overview","examTraps":["Check DEG mode"]}\n```';
  const parsed = parseLocalAiEnrichmentJson(fenced);
  assert.equal(parsed?.summary, 'Kinematics overview');
  assert.deepEqual(parsed?.examTraps, ['Check DEG mode']);
  assert.equal(parseLocalAiEnrichmentJson('not valid json'), null);
});
