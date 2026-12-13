import {
  CalculatorModel,
  ChatMessage,
  LocalAiConfig,
  PdfDocumentItem,
  QuizQuestion,
  ReviewerFormula,
  StudyMode,
  WorkedExample,
} from '../types';

export const DEFAULT_LOCAL_AI_CONFIG: LocalAiConfig = {
  provider: 'ollama',
  endpointUrl: 'http://localhost:11434',
  model: 'qwen2.5-math:7b',
  autoEnrichOnImport: true,
};

export interface LocalAiConnectionStatus {
  ok: boolean;
  models: string[];
  message: string;
  latencyMs?: number;
}

export interface LocalAiTutorRequest {
  config: LocalAiConfig;
  pdf: PdfDocumentItem;
  example: WorkedExample;
  studyMode: StudyMode;
  calculatorModel: CalculatorModel;
  liveParams: Record<string, number | string>;
  history: ChatMessage[];
  question: string;
}

interface BrowserLanguageModelSession {
  prompt: (input: string) => Promise<string>;
  destroy?: () => void;
}

interface BrowserLanguageModelApi {
  availability?: () => Promise<string>;
  create: (options?: { systemPrompt?: string }) => Promise<BrowserLanguageModelSession>;
}

function getBrowserLanguageModel(): BrowserLanguageModelApi | null {
  if (typeof globalThis === 'undefined') return null;
  const g = globalThis as unknown as { LanguageModel?: BrowserLanguageModelApi };
  return g.LanguageModel && typeof g.LanguageModel.create === 'function' ? g.LanguageModel : null;
}

export function isBrowserBuiltInAiAvailable(): boolean {
  return getBrowserLanguageModel() !== null;
}

export function validateLocalEndpointUrl(rawUrl: string): { ok: true; url: string } | { ok: false; error: string } {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return { ok: false, error: 'Enter a local AI endpoint URL (e.g. http://localhost:11434).' };
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return { ok: false, error: 'Endpoint URL must use http:// or https://.' };
    }
    const cleanPath = parsed.pathname.replace(/\/+$/, '');
    return { ok: true, url: `${parsed.origin}${cleanPath}` };
  } catch {
    return { ok: false, error: 'Invalid URL format. Example: http://localhost:11434' };
  }
}

export function normalizeOpenAiBaseUrl(cleanUrl: string): string {
  return cleanUrl.endsWith('/v1') ? cleanUrl : `${cleanUrl}/v1`;
}

export async function testLocalAiConnection(
  config: LocalAiConfig,
  fetchImpl: typeof fetch = fetch,
): Promise<LocalAiConnectionStatus> {
  const start = Date.now();

  if (config.provider === 'browser-ai') {
    const api = getBrowserLanguageModel();
    if (!api) {
      return {
        ok: false,
        models: [],
        message: 'Browser Built-in AI (LanguageModel API) is not enabled in this browser. Use Ollama or LM Studio instead.',
      };
    }
    try {
      const state = api.availability ? await api.availability() : 'available';
      if (state === 'unavailable') {
        return {
          ok: false,
          models: [],
          message: 'Browser Built-in AI is unavailable on this device.',
        };
      }
      return {
        ok: true,
        models: ['browser-builtin-llm'],
        message: `Browser Built-in AI ready (${state}). Runs 100% offline inside the browser.`,
        latencyMs: Date.now() - start,
      };
    } catch (err) {
      return {
        ok: false,
        models: [],
        message: err instanceof Error ? err.message : 'Could not query browser AI availability.',
      };
    }
  }

  const validated = validateLocalEndpointUrl(config.endpointUrl);
  if (!validated.ok) {
    return { ok: false, models: [], message: validated.error };
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);

  try {
    if (config.provider === 'ollama') {
      const res = await fetchImpl(`${validated.url}/api/tags`, {
        method: 'GET',
        signal: controller.signal,
      });
      if (!res.ok) {
        return {
          ok: false,
          models: [],
          message: `Ollama responded with HTTP ${res.status}. Verify Ollama is running on ${validated.url}.`,
        };
      }
      const data = (await res.json()) as { models?: Array<{ name?: string }> };
      const models = (data.models ?? [])
        .map((m) => (typeof m.name === 'string' ? m.name : ''))
        .filter(Boolean);
      return {
        ok: true,
        models,
        latencyMs: Date.now() - start,
        message:
          models.length > 0
            ? `Connected to local Ollama (${models.length} model${models.length === 1 ? '' : 's'} installed).`
            : 'Connected to Ollama, but no models are pulled yet (run: ollama pull qwen2.5-math:7b).',
      };
    }

    // OpenAI-compatible local server (LM Studio, llama.cpp, Jan, vLLM)
    const base = normalizeOpenAiBaseUrl(validated.url);
    const res = await fetchImpl(`${base}/models`, {
      method: 'GET',
      signal: controller.signal,
    });
    if (!res.ok) {
      return {
        ok: false,
        models: [],
        message: `Local server responded with HTTP ${res.status} at ${base}/models.`,
      };
    }
    const data = (await res.json()) as { data?: Array<{ id?: string }> };
    const models = (data.data ?? [])
      .map((m) => (typeof m.id === 'string' ? m.id : ''))
      .filter(Boolean);
    return {
      ok: true,
      models,
      latencyMs: Date.now() - start,
      message:
        models.length > 0
          ? `Connected to local OpenAI server (${models.length} model${models.length === 1 ? '' : 's'}).`
          : 'Connected to local server. Load a model in LM Studio or llama.cpp to begin.',
    };
  } catch (err) {
    const isAbort = err instanceof Error && err.name === 'AbortError';
    const corsTip =
      config.provider === 'ollama'
        ? 'Start Ollama with CORS enabled: OLLAMA_ORIGINS="*" ollama serve'
        : 'Ensure your local server (LM Studio / llama.cpp) is running with CORS enabled.';
    return {
      ok: false,
      models: [],
      message: isAbort
        ? `Timed out reaching ${validated.url}. ${corsTip}`
        : `Could not reach ${validated.url}. ${corsTip}`,
    };
  } finally {
    clearTimeout(timeout);
  }
}

async function runLocalChatCompletion(
  config: LocalAiConfig,
  systemPrompt: string,
  messages: Array<{ role: 'user' | 'assistant'; content: string }>,
  jsonMode = false,
  fetchImpl: typeof fetch = fetch,
): Promise<string> {
  if (config.provider === 'browser-ai') {
    const api = getBrowserLanguageModel();
    if (!api) {
      throw new Error(
        'Browser Built-in AI is unavailable. Switch to Ollama or LM Studio in Settings → Local AI Engine.',
      );
    }
    const session = await api.create({ systemPrompt });
    try {
      const transcript = messages
        .map((m) => `${m.role === 'user' ? 'Student' : 'Tutor'}: ${m.content}`)
        .join('\n\n');
      return (await session.prompt(transcript)).trim();
    } finally {
      session.destroy?.();
    }
  }

  const validated = validateLocalEndpointUrl(config.endpointUrl);
  if (!validated.ok) {
    throw new Error(validated.error);
  }
  const modelName = config.model.trim();
  if (!modelName) {
    throw new Error('Select or enter a local AI model name in Settings → Local AI Engine.');
  }

  const payloadMessages = [{ role: 'system', content: systemPrompt }, ...messages];

  if (config.provider === 'ollama') {
    const res = await fetchImpl(`${validated.url}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: modelName,
        stream: false,
        ...(jsonMode ? { format: 'json' } : {}),
        messages: payloadMessages,
      }),
    });
    if (!res.ok) {
      const bodyText = await res.text().catch(() => '');
      throw new Error(
        `Local Ollama error (${res.status}): ${bodyText.slice(0, 140) || 'Check that the model is pulled locally.'}`,
      );
    }
    const data = (await res.json()) as { message?: { content?: string }; response?: string };
    const text = (data.message?.content ?? data.response ?? '').trim();
    if (!text) throw new Error('Local Ollama returned an empty response.');
    return text;
  }

  // OpenAI-compatible local server
  const base = normalizeOpenAiBaseUrl(validated.url);
  const res = await fetchImpl(`${base}/chat/completions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: modelName,
      stream: false,
      ...(jsonMode ? { response_format: { type: 'json_object' } } : {}),
      messages: payloadMessages,
    }),
  });
  if (!res.ok) {
    const bodyText = await res.text().catch(() => '');
    throw new Error(
      `Local AI server error (${res.status}): ${bodyText.slice(0, 140) || 'Verify your local server is running.'}`,
    );
  }
  const data = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const text = (data.choices?.[0]?.message?.content ?? '').trim();
  if (!text) throw new Error('Local AI server returned an empty response.');
  return text;
}

export function buildTutorSystemPrompt(req: Omit<LocalAiTutorRequest, 'config' | 'history' | 'question'>): string {
  const activePage = req.pdf.pages.find((p) => p.pageNumber === req.example.pageNumber) ?? req.pdf.pages[0];
  const formulaSummary = req.pdf.formulas
    .slice(0, 8)
    .map((f) => `${f.lhs} = ${f.num && f.den ? `(${f.num})/(${f.den})` : f.expression ?? ''} [${f.units}] (p. ${f.pageNumber ?? 1})`)
    .join('\n');

  const paramSummary = Object.entries(req.liveParams)
    .map(([k, v]) => `${k}=${v}`)
    .join(', ');

  return [
    'You are RUG, a concise, accurate offline Engineering STEM Tutor for Physics, Calculus, and Circuits.',
    `Active Document: ${req.pdf.fileName} (${req.pdf.subject})`,
    `Active Topic: ${req.example.title} (Page ${req.example.pageNumber})`,
    `Calculator Model: ${req.calculatorModel}`,
    `Study Mode: ${req.studyMode === 'words' ? 'Conceptual Plain Words (explain intuition clearly before math)' : 'Step-by-Step Engineering Math with explicit SI units'}`,
    activePage ? `Source Excerpt (p. ${activePage.pageNumber}): ${activePage.excerpt}` : '',
    formulaSummary ? `Extracted Equations:\n${formulaSummary}` : '',
    paramSummary ? `Current Live Simulation Parameters: ${paramSummary}` : '',
    'Rules: Keep answers concise, verify units explicitly, include exact Casio/Canon keystroke hints when asked, and cite page numbers from the document when relevant.',
  ]
    .filter(Boolean)
    .join('\n');
}

export async function askLocalAiTutor(
  req: LocalAiTutorRequest,
  fetchImpl: typeof fetch = fetch,
): Promise<string> {
  const systemPrompt = buildTutorSystemPrompt(req);
  const recentHistory = req.history.slice(-8).map((m) => ({
    role: m.role,
    content: m.text.slice(0, 1200),
  }));
  recentHistory.push({ role: 'user', content: req.question.trim().slice(0, 1600) });

  try {
    return await runLocalChatCompletion(req.config, systemPrompt, recentHistory, false, fetchImpl);
  } catch (err) {
    if (err instanceof TypeError) {
      const hint =
        req.config.provider === 'ollama'
          ? `Cannot reach local Ollama at ${req.config.endpointUrl}. Start it with OLLAMA_ORIGINS="*" ollama serve or configure Local AI in Settings.`
          : `Cannot reach local AI at ${req.config.endpointUrl}. Ensure your local server is running with CORS enabled.`;
      throw new Error(hint);
    }
    throw err;
  }
}

export interface LocalAiEnrichmentPayload {
  summary?: string;
  examTraps?: string[];
  unitsCheck?: string;
  formulas?: Array<{
    name: string;
    lhs: string;
    num?: string;
    den?: string;
    expression?: string;
    calcTip?: string;
    units?: string;
    pageNumber?: number;
  }>;
  quizQuestions?: Array<{
    prompt: string;
    verifiedStepLabel: string;
    verifiedStepMath: string;
    stepPrompt: string;
    choices: string[];
    correctChoiceIndex: number;
    explanation: string;
    pageNumber?: number;
  }>;
}

export function parseLocalAiEnrichmentJson(rawText: string): LocalAiEnrichmentPayload | null {
  const trimmed = rawText.trim();
  const fencedMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const jsonCandidate = fencedMatch ? fencedMatch[1].trim() : trimmed;
  const firstBrace = jsonCandidate.indexOf('{');
  const lastBrace = jsonCandidate.lastIndexOf('}');
  if (firstBrace === -1 || lastBrace <= firstBrace) return null;

  try {
    const parsed = JSON.parse(jsonCandidate.slice(firstBrace, lastBrace + 1));
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
    return parsed as LocalAiEnrichmentPayload;
  } catch {
    return null;
  }
}

export async function enrichPdfWithLocalAi(
  baseDoc: PdfDocumentItem,
  config: LocalAiConfig,
  fetchImpl: typeof fetch = fetch,
): Promise<{ doc: PdfDocumentItem; enriched: boolean }> {
  const pageSnippet = baseDoc.pages
    .slice(0, 8)
    .map((p) => `[Page ${p.pageNumber}] ${p.sectionLabel}: ${p.excerpt}`)
    .join('\n')
    .slice(0, 5000);

  if (!pageSnippet.trim()) {
    return { doc: baseDoc, enriched: false };
  }

  const systemPrompt =
    'You are an offline Engineering STEM textbook extractor. Return ONLY valid JSON with keys: summary (string), unitsCheck (string), examTraps (array of up to 4 short strings), formulas (array of objects with name, lhs, num, den, expression, calcTip, units, pageNumber), and quizQuestions (array of up to 3 objects with prompt, verifiedStepLabel, verifiedStepMath, stepPrompt, choices (4 strings), correctChoiceIndex (0-3), explanation, pageNumber).';

  const userPrompt = `Extract study material from "${baseDoc.fileName}" (${baseDoc.subject}):\n\n${pageSnippet}`;

  try {
    const raw = await runLocalChatCompletion(
      config,
      systemPrompt,
      [{ role: 'user', content: userPrompt }],
      true,
      fetchImpl,
    );
    const parsed = parseLocalAiEnrichmentJson(raw);
    if (!parsed) return { doc: baseDoc, enriched: false };

    const aiFormulas: ReviewerFormula[] = Array.isArray(parsed.formulas)
      ? parsed.formulas
          .filter((f) => f && typeof f.lhs === 'string' && f.lhs.trim())
          .slice(0, 10)
          .map((f, idx) => ({
            id: `${baseDoc.id}-ai-f-${idx + 1}`,
            name: typeof f.name === 'string' && f.name.trim() ? f.name.trim() : `Equation ${idx + 1}`,
            lhs: f.lhs.trim(),
            num: typeof f.num === 'string' && f.num.trim() ? f.num.trim() : undefined,
            den: typeof f.den === 'string' && f.den.trim() ? f.den.trim() : undefined,
            expression: typeof f.expression === 'string' && f.expression.trim() ? f.expression.trim() : undefined,
            calcTip: typeof f.calcTip === 'string' && f.calcTip.trim() ? f.calcTip.trim() : 'Verify units before solving.',
            units: typeof f.units === 'string' && f.units.trim() ? f.units.trim() : 'SI units',
            pageNumber: typeof f.pageNumber === 'number' && f.pageNumber >= 1 ? f.pageNumber : 1,
          }))
      : [];

    const aiQuizzes: QuizQuestion[] = Array.isArray(parsed.quizQuestions)
      ? parsed.quizQuestions
          .filter((q) => q && typeof q.prompt === 'string' && Array.isArray(q.choices) && q.choices.length >= 2)
          .slice(0, 4)
          .map((q, idx) => {
            const safeChoices = q.choices.slice(0, 4).map((c) => String(c));
            const safeIdx =
              typeof q.correctChoiceIndex === 'number' &&
              q.correctChoiceIndex >= 0 &&
              q.correctChoiceIndex < safeChoices.length
                ? q.correctChoiceIndex
                : 0;
            return {
              id: `${baseDoc.id}-ai-q-${idx + 1}`,
              sourceTag: `Local AI · p. ${typeof q.pageNumber === 'number' ? q.pageNumber : 1}`,
              subject: baseDoc.subject,
              prompt: q.prompt.trim(),
              verifiedStepLabel: q.verifiedStepLabel?.trim() || 'Key Relation',
              verifiedStepMath: q.verifiedStepMath?.trim() || baseDoc.formulas[0]?.lhs || 'Apply governing law',
              stepPrompt: q.stepPrompt?.trim() || 'Choose the valid rearrangement:',
              stepOptionA: { lhs: 'Step A', num: safeChoices[safeIdx], den: '1' },
              stepOptionB: { lhs: 'Step B', num: safeChoices[(safeIdx + 1) % safeChoices.length], den: '1' },
              correctStepOption: 'A',
              choices: safeChoices,
              correctChoiceIndex: safeIdx,
              explanation: q.explanation?.trim() || 'Derived from the uploaded document.',
              pageNumber: typeof q.pageNumber === 'number' ? q.pageNumber : 1,
            };
          })
      : [];

    const mergedDoc: PdfDocumentItem = {
      ...baseDoc,
      summary: typeof parsed.summary === 'string' && parsed.summary.trim() ? parsed.summary.trim() : baseDoc.summary,
      unitsCheck:
        typeof parsed.unitsCheck === 'string' && parsed.unitsCheck.trim()
          ? parsed.unitsCheck.trim()
          : baseDoc.unitsCheck,
      examTraps:
        Array.isArray(parsed.examTraps) && parsed.examTraps.length > 0
          ? parsed.examTraps.filter((t) => typeof t === 'string' && t.trim()).slice(0, 4)
          : baseDoc.examTraps,
      formulas: aiFormulas.length > 0 ? aiFormulas : baseDoc.formulas,
      quizQuestions: aiQuizzes.length > 0 ? aiQuizzes : baseDoc.quizQuestions,
    };

    return { doc: mergedDoc, enriched: true };
  } catch {
    return { doc: baseDoc, enriched: false };
  }
}
