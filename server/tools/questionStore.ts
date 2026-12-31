import fs from 'node:fs';
import path from 'node:path';
import type {
  ClarificationQuestion,
  QuestionAnswerItem,
  QuestionRequest,
} from '../../src/engine/studio/modifyTypes.ts';
import { assertValidSessionId, getSessionsRoot } from './reportStore.ts';

function resolveQuestionsFile(sessionId: string): string {
  const validId = assertValidSessionId(sessionId);
  const root = getSessionsRoot();
  const sessionDir = path.resolve(root, validId);
  if (!sessionDir.startsWith(root + path.sep)) {
    throw new Error('Session directory escapes configured root.');
  }
  const filePath = path.resolve(sessionDir, 'QUESTIONS.json');
  if (!filePath.startsWith(sessionDir + path.sep)) {
    throw new Error('Questions file escapes session directory.');
  }
  return filePath;
}

function loadSessionQuestions(sessionId: string): QuestionRequest[] {
  const filePath = resolveQuestionsFile(sessionId);
  if (!fs.existsSync(filePath)) return [];
  try {
    const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    return Array.isArray(parsed) ? (parsed as QuestionRequest[]) : [];
  } catch {
    return [];
  }
}

function saveSessionQuestions(sessionId: string, requests: QuestionRequest[]): void {
  const filePath = resolveQuestionsFile(sessionId);
  const dir = path.dirname(filePath);
  fs.mkdirSync(dir, { recursive: true });
  const tmpPath = path.join(dir, `.tmp.QUESTIONS.${process.pid}.${Date.now()}.json`);
  fs.writeFileSync(tmpPath, JSON.stringify(requests, null, 2), 'utf8');
  fs.renameSync(tmpPath, filePath);
}

function normalizeQuestions(raw: ClarificationQuestion[]): ClarificationQuestion[] {
  if (!Array.isArray(raw) || raw.length === 0) {
    throw new Error('question tool requires at least one question.');
  }
  return raw.map((q, idx) => {
    const question = String(q?.question ?? '').trim();
    const header = String(q?.header ?? `Question ${idx + 1}`).trim();
    if (!question) {
      throw new Error(`Question ${idx + 1} is missing text.`);
    }
    if (header.length > 30) {
      throw new Error(`Question ${idx + 1} header exceeds 30 characters: "${header}".`);
    }
    if (!Array.isArray(q.options) || q.options.length < 2 || q.options.length > 4) {
      throw new Error(`Question ${idx + 1} must provide 2 to 4 options.`);
    }
    const recommendedCount = q.options.filter((o) => /\(Recommended\)/i.test(String(o?.label ?? ''))).length;
    if (recommendedCount > 1) {
      throw new Error(`Question ${idx + 1} marks more than one option as (Recommended).`);
    }
    const options = q.options.map((opt) => ({
      label: String(opt?.label ?? '').trim(),
      description: String(opt?.description ?? '').trim(),
    }));
    if (options.some((o) => !o.label)) {
      throw new Error(`Question ${idx + 1} contains an empty option label.`);
    }
    return {
      question,
      header,
      options,
      multiple: Boolean(q.multiple),
    };
  });
}

export function askQuestions(params: {
  sessionId: string;
  questions: ClarificationQuestion[];
  context?: string;
}): { questionRequestId: string; status: 'pending'; request: QuestionRequest } {
  const validId = assertValidSessionId(params.sessionId);
  const questions = normalizeQuestions(params.questions);
  const requests = loadSessionQuestions(validId);

  const request: QuestionRequest = {
    questionRequestId: `q-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    sessionId: validId,
    ...(params.context ? { context: String(params.context).trim() } : {}),
    questions,
    status: 'pending',
    createdAt: new Date().toISOString(),
  };

  requests.push(request);
  saveSessionQuestions(validId, requests);

  return {
    questionRequestId: request.questionRequestId,
    status: 'pending',
    request,
  };
}

export function getPendingQuestion(sessionId: string): QuestionRequest | null {
  const validId = assertValidSessionId(sessionId);
  const requests = loadSessionQuestions(validId);
  for (let i = requests.length - 1; i >= 0; i--) {
    if (requests[i].status === 'pending') {
      return requests[i];
    }
  }
  return null;
}

export function answerQuestion(params: {
  sessionId: string;
  questionRequestId: string;
  answers: QuestionAnswerItem[];
}): { ok: true; request: QuestionRequest } {
  const validId = assertValidSessionId(params.sessionId);
  const requests = loadSessionQuestions(validId);
  const target = requests.find((r) => r.questionRequestId === params.questionRequestId);
  if (!target) {
    throw new Error(`Question request "${params.questionRequestId}" not found for session "${validId}".`);
  }
  if (!Array.isArray(params.answers)) {
    throw new Error('answers must be an array.');
  }

  target.status = 'answered';
  target.answers = params.answers.map((a) => ({
    questionIndex: Number(a.questionIndex),
    selectedLabels: Array.isArray(a.selectedLabels) ? a.selectedLabels.map(String) : [],
    ...(a.freeText ? { freeText: String(a.freeText) } : {}),
  }));
  target.answeredAt = new Date().toISOString();
  saveSessionQuestions(validId, requests);

  return { ok: true, request: target };
}

export function listQuestions(sessionId: string): QuestionRequest[] {
  const validId = assertValidSessionId(sessionId);
  return loadSessionQuestions(validId);
}
