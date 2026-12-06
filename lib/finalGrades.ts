export type FinalGradeInfo = {
  finalGrade: number | null;
  letterGrade: string | null;
  gradeRemarks: string | null;
  gradedAt: string | null;
  gradedBy: string | null;
};

/**
 * Converts a numeric percentage score (0-100) into an academic letter grade.
 */
export function computeLetterGrade(score: number): string {
  if (score >= 97) return 'A+';
  if (score >= 93) return 'A';
  if (score >= 90) return 'A-';
  if (score >= 87) return 'B+';
  if (score >= 83) return 'B';
  if (score >= 80) return 'B-';
  if (score >= 77) return 'C+';
  if (score >= 73) return 'C';
  if (score >= 70) return 'C-';
  if (score >= 60) return 'D';
  return 'F';
}

function parseMetadataObject(raw: unknown): Record<string, unknown> {
  if (!raw) return {};
  if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : {};
    } catch {
      return {};
    }
  }
  return typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
}

/**
 * Extracts teacher-assigned final grade details from enrollment metadata.
 */
export function extractFinalGrade(rawMetadata: unknown): FinalGradeInfo {
  const meta = parseMetadataObject(rawMetadata);
  const rawScore = meta.final_grade;
  const parsedScore =
    typeof rawScore === 'number'
      ? rawScore
      : typeof rawScore === 'string' && rawScore.trim() !== ''
        ? Number(rawScore)
        : NaN;

  if (!Number.isFinite(parsedScore)) {
    return {
      finalGrade: null,
      letterGrade: null,
      gradeRemarks: typeof meta.grade_remarks === 'string' ? meta.grade_remarks : null,
      gradedAt: typeof meta.graded_at === 'string' ? meta.graded_at : null,
      gradedBy: typeof meta.graded_by === 'string' ? meta.graded_by : null
    };
  }

  const clamped = Math.max(0, Math.min(100, Math.round(parsedScore * 10) / 10));
  const letterGrade =
    typeof meta.letter_grade === 'string' && meta.letter_grade
      ? meta.letter_grade
      : computeLetterGrade(clamped);

  return {
    finalGrade: clamped,
    letterGrade,
    gradeRemarks: typeof meta.grade_remarks === 'string' ? meta.grade_remarks : null,
    gradedAt: typeof meta.graded_at === 'string' ? meta.graded_at : null,
    gradedBy: typeof meta.graded_by === 'string' ? meta.graded_by : null
  };
}

/**
 * Merges a teacher-assigned final grade into existing enrollment metadata.
 */
export function buildFinalGradeMetadata(
  rawMetadata: unknown,
  input: {
    finalGrade: number | null;
    remarks?: string | null;
    gradedBy: string;
    gradedAt?: string;
  }
): Record<string, unknown> {
  const base = { ...parseMetadataObject(rawMetadata) };
  if (input.finalGrade === null) {
    delete base.final_grade;
    delete base.letter_grade;
    delete base.grade_remarks;
    delete base.graded_at;
    delete base.graded_by;
    return base;
  }

  const clamped = Math.max(0, Math.min(100, Math.round(input.finalGrade * 10) / 10));
  const trimmedRemarks = input.remarks?.trim() || null;
  return {
    ...base,
    final_grade: clamped,
    letter_grade: computeLetterGrade(clamped),
    grade_remarks: trimmedRemarks,
    graded_at: input.gradedAt ?? new Date().toISOString(),
    graded_by: input.gradedBy
  };
}
