import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildFinalGradeMetadata,
  computeLetterGrade,
  extractFinalGrade
} from '../lib/finalGrades.ts';

describe('finalGrades', () => {
  it('computes accurate letter grades from numeric scores', () => {
    assert.equal(computeLetterGrade(98), 'A+');
    assert.equal(computeLetterGrade(94), 'A');
    assert.equal(computeLetterGrade(88), 'B+');
    assert.equal(computeLetterGrade(75), 'C');
    assert.equal(computeLetterGrade(62), 'D');
    assert.equal(computeLetterGrade(55), 'F');
  });

  it('builds and extracts final grade metadata from JSON strings or objects', () => {
    const merged = buildFinalGradeMetadata('{"cohort":"2026"}', {
      finalGrade: 94.5,
      remarks: 'Excellent capstone project',
      gradedBy: 'inst-1',
      gradedAt: '2026-12-06T12:00:00.000Z'
    });

    assert.equal(merged.cohort, '2026');
    const extracted = extractFinalGrade(JSON.stringify(merged));
    assert.equal(extracted.finalGrade, 94.5);
    assert.equal(extracted.letterGrade, 'A');
    assert.equal(extracted.gradeRemarks, 'Excellent capstone project');
    assert.equal(extracted.gradedAt, '2026-12-06T12:00:00.000Z');
  });

  it('clears final grade fields when finalGrade is null', () => {
    const cleared = buildFinalGradeMetadata(
      { final_grade: 88, letter_grade: 'B+', grade_remarks: 'Good' },
      { finalGrade: null, gradedBy: 'inst-1' }
    );
    const extracted = extractFinalGrade(cleared);
    assert.equal(extracted.finalGrade, null);
    assert.equal(extracted.letterGrade, null);
    assert.equal(extracted.gradeRemarks, null);
  });
});
