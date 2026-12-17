import type { Assessment, Attempt, Question, QuestionType, AssessmentType } from '@/database/schema';

export type AssessmentPayload = {
  title: string;
  course_id: string;
  assessment_type: AssessmentType;
  due_date: string;
  max_attempts: number;
  passing_score?: number;
  time_limit_minutes?: number | null;
  published: boolean;
  created_by: string;
  metadata?: Record<string, unknown>;
};

export type QuestionPayload = {
  assessment_id?: string;
  prompt: string;
  question_type: QuestionType;
  choices?: string[];
  correct_answer?: string | string[] | boolean;
  points: number;
  bank?: string;
  position: number;
  metadata?: Record<string, unknown>;
};

export type AttemptPayload = {
  assessment_id: string;
  user_id: string;
  answers: Array<{
    question_id: string;
    response: string | string[] | boolean;
  }>;
};

export type ManualGradePayload = {
  attempt_id: string;
  score: number;
  feedback?: string;
  status: 'graded' | 'returned';
};

export type QuestionBankSummary = {
  name: string;
  questions: number;
};

export async function fetchAssessments(userId?: string): Promise<Assessment[]> {
  const search = userId ? `?user_id=${encodeURIComponent(userId)}` : '';
  const response = await fetch(`/api/lms/assessments${search}`);
  if (!response.ok) {
    throw new Error('Unable to fetch assessments');
  }
  return response.json();
}

export async function fetchAssessmentDetails(assessmentId: string): Promise<Assessment | null> {
  const response = await fetch(`/api/lms/assessments?assessment_id=${encodeURIComponent(assessmentId)}`);
  if (!response.ok) {
    throw new Error('Unable to load assessment details');
  }
  const data = (await response.json()) as Assessment[];
  return Array.isArray(data) ? (data[0] ?? null) : null;
}

export async function createAssessment(payload: AssessmentPayload): Promise<Assessment> {
  const response = await fetch('/api/lms/assessments', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(body?.message || 'Unable to create assessment');
  }

  return response.json();
}

export async function fetchQuestions(assessmentId?: string, bank?: string): Promise<Question[]> {
  const params = new URLSearchParams();
  if (assessmentId) params.append('assessment_id', assessmentId);
  if (bank) params.append('bank', bank);
  const response = await fetch(`/api/lms/questions?${params.toString()}`);
  if (!response.ok) {
    throw new Error('Unable to load questions');
  }
  return response.json();
}

export async function createQuestion(payload: QuestionPayload): Promise<Question> {
  const response = await fetch('/api/lms/questions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(body?.message || 'Unable to create question');
  }
  return response.json();
}

export async function submitAttempt(payload: AttemptPayload): Promise<Attempt> {
  const response = await fetch('/api/lms/attempts', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(body?.message || 'Unable to submit attempt');
  }

  return response.json();
}

export type AttemptAnswerDetail = {
  id: string;
  attempt_id: string;
  question_id: string;
  response: unknown;
  score: number | null;
  feedback: string | null;
  prompt: string | null;
  question_type: string | null;
  points: number | null;
  position: number | null;
};

export type EnrichedAttempt = Attempt & {
  learner_name?: string;
  learner_email?: string;
  answers?: AttemptAnswerDetail[];
};

export async function fetchAttempts(
  userId?: string,
  assessmentId?: string,
  options?: { includeAnswers?: boolean }
): Promise<EnrichedAttempt[]> {
  const params = new URLSearchParams();
  if (userId) params.append('user_id', userId);
  if (assessmentId) params.append('assessment_id', assessmentId);
  if (options?.includeAnswers) params.append('include_answers', 'true');
  const response = await fetch(`/api/lms/attempts?${params.toString()}`);
  if (!response.ok) {
    throw new Error('Unable to fetch attempts');
  }
  return response.json();
}

export async function gradeAttempt(payload: ManualGradePayload): Promise<Attempt> {
  const response = await fetch('/api/lms/attempts', {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(body?.message || 'Unable to grade attempt');
  }
  return response.json();
}

export async function fetchQuestionBanks(): Promise<QuestionBankSummary[]> {
  const response = await fetch('/api/lms/questions?bank_only=true');
  if (!response.ok) {
    throw new Error('Unable to fetch question banks');
  }
  return response.json();
}

export async function updateAssessment(
  id: string,
  payload: Partial<Omit<AssessmentPayload, 'created_by' | 'course_id'>> & { status?: string }
): Promise<Assessment> {
  const response = await fetch('/api/lms/assessments', {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id, ...payload })
  });
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(body?.message || 'Unable to update assessment');
  }
  return response.json();
}

export async function deleteAssessment(id: string): Promise<void> {
  const response = await fetch(`/api/lms/assessments?id=${encodeURIComponent(id)}`, {
    method: 'DELETE'
  });
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(body?.message || 'Unable to delete assessment');
  }
}

export async function updateQuestion(
  id: string,
  payload: Partial<Omit<QuestionPayload, 'assessment_id'>>
): Promise<Question> {
  const response = await fetch('/api/lms/questions', {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id, ...payload })
  });
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(body?.message || 'Unable to update question');
  }
  return response.json();
}

export async function deleteQuestion(id: string): Promise<void> {
  const response = await fetch(`/api/lms/questions?id=${encodeURIComponent(id)}`, {
    method: 'DELETE'
  });
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(body?.message || 'Unable to delete question');
  }
}


export async function duplicateAssessment(id: string): Promise<{
  assessment: Assessment;
  copiedQuestions: number;
}> {
  const response = await fetch('/api/lms/assessments/duplicate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id })
  });
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(body?.message || 'Unable to duplicate assessment');
  }
  return response.json();
}
