import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { canAccessPrivateUpload } from '../lib/uploadSecurity.ts';
import { getBotReply } from '../lib/chatbotIntents.ts';
import { computeAttendanceSummary } from '../lib/attendance.ts';
import { evaluateAtRiskLearners } from '../lib/atRiskAlerts.ts';
import { evaluateCourseModuleUnlocks } from '../lib/moduleUnlock.ts';
import { parseBulkUsersCsv } from '../lib/csvUserImport.ts';
import { toCsv } from '../utils/csvExport.ts';
import { formatCountdown, resolveQuizTimeLimitMinutes } from '../lib/quizTimer.ts';
import { calculateLearnerXp } from '../lib/gamification.ts';
import { normalizeDateKey } from '../lib/schedule.ts';
import { extractAttachmentsAndText } from '../lib/submissionAttachments.ts';
import { createSqliteClient } from '../lib/sqliteClientAdapter.ts';
import { getSqliteDb } from '../lib/sqliteDb.ts';

describe('audit regression fixes', () => {
  it('blocks case-variant private assignment upload access on case-insensitive filesystems', () => {
    assert.equal(canAccessPrivateUpload(['Assignments', 'student-2', 'hw.pdf'], 'student-1', 'student'), false);
    assert.equal(canAccessPrivateUpload(['ASSIGNMENTS', 'student-2', 'hw.pdf'], 'student-1', 'student'), false);
    assert.equal(canAccessPrivateUpload(['Assignments', 'student-1', 'hw.pdf'], 'student-1', 'student'), true);
  });

  it('prevents chatbot short greeting keywords from hijacking common English questions', () => {
    const quizReply = getBotReply('What is this quiz about?');
    assert.ok(quizReply.includes('Assessments & Quizzes'), `Expected quiz reply, got: ${quizReply}`);

    const arReply = getBotReply('Which AR labs are available?');
    assert.ok(arReply.includes('AR Solar System Explorer'), `Expected AR reply, got: ${arReply}`);
  });

  it('does not penalize attendance rate for excused absences', () => {
    const summary = computeAttendanceSummary([
      { status: 'present' },
      { status: 'excused' }
    ]);
    assert.equal(summary.total, 2);
    assert.equal(summary.excused, 1);
    assert.equal(summary.rate, 100);

    const onlyExcused = computeAttendanceSummary([{ status: 'excused' }]);
    assert.equal(onlyExcused.rate, 100);
  });

  it('excludes dropped enrollments from at-risk alerts', () => {
    const alerts = evaluateAtRiskLearners([
      {
        id: 'enr-dropped',
        userId: 'u-1',
        studentName: 'Dropped Learner',
        email: 'dropped@saintfrancis.edu',
        courseId: 'c-1',
        courseTitle: 'STEAM 101',
        progress: 0,
        status: 'dropped',
        avgScore: 20,
        missedSessions: 4
      }
    ]);
    assert.equal(alerts.length, 0);
  });

  it('enforces transitive module unlocking when an intermediate module has no published lessons', () => {
    const status = evaluateCourseModuleUnlocks({
      modules: [
        { id: 'm1', title: 'Mod 1', position: 1 },
        { id: 'm2', title: 'Mod 2 (Empty)', position: 2 },
        { id: 'm3', title: 'Mod 3', position: 3 }
      ],
      lessons: [{ id: 'l1', module_id: 'm1', published: true }],
      completedLessonIds: new Set<string>(),
      policy: { sequentialUnlock: true, requireQuizPass: false, minQuizScore: 70 },
      hasCourseQuizzes: false,
      bestQuizScore: null
    });

    assert.equal(status.m1.unlocked, true);
    assert.equal(status.m2.unlocked, false);
    assert.equal(status.m3.unlocked, false);
  });

  it('does not poison CSV duplicate detection when an earlier row with the same email is invalid', () => {
    const csv = [
      'firstName,lastName,email,role',
      ',MissingFirst,alex.dup@saintfrancis.edu,student',
      'Alex,Valid,alex.dup@saintfrancis.edu,student'
    ].join('\n');

    const parsed = parseBulkUsersCsv(csv);
    assert.equal(parsed.errorCount, 1);
    assert.equal(parsed.validUsers.length, 1);
    assert.equal(parsed.validUsers[0].email, 'alex.dup@saintfrancis.edu');
    assert.equal(parsed.rows[1].valid, true);
  });

  it('neutralizes CSV formula injection characters while preserving numeric values', () => {
    const csv = toCsv(
      [{ name: '=CMD()', score: -5, note: '+1+1' }],
      [
        { header: 'Name', accessor: (r) => r.name },
        { header: 'Score', accessor: (r) => r.score },
        { header: 'Note', accessor: (r) => r.note }
      ]
    );
    const dataLine = csv.split('\r\n')[1];
    assert.equal(dataLine, "'=CMD(),-5,'+1+1");
  });

  it('handles edge cases in quizTimer, gamification, schedule, and submissionAttachments', () => {
    assert.equal(resolveQuizTimeLimitMinutes({ time_limit_minutes: 0.4 }), 1);
    assert.equal(resolveQuizTimeLimitMinutes({ metadata: { time_limit_minutes: true } }), null);
    assert.equal(formatCountdown(Number.NaN), '00:00');
    assert.equal(
      calculateLearnerXp({ totalProgress: Number.NaN, completedCourses: 1, attemptsCount: 0, averageScore: 0 }),
      150
    );
    assert.equal(normalizeDateKey('2026-02-31'), null);
    assert.equal(normalizeDateKey('2026-99-99'), null);
    assert.equal(normalizeDateKey('2026-12-20invalid'), null);

    const parsed = extractAttachmentsAndText(
      'Attachment: /uploads/../../etc/passwd\nAttachment: /api/lms/uploads/assignments/u1/report.pdf#page=2'
    );
    assert.equal(parsed.attachments.length, 1);
    assert.equal(parsed.attachments[0].kind, 'pdf');
    assert.equal(parsed.attachments[0].fileName, 'report.pdf');
  });

  it('respects .contains() filters on SqliteQueryBuilder update and delete without mutating other rows', async () => {
    const client = createSqliteClient();
    const db = getSqliteDb();
    const instructor = db
      .prepare("SELECT id FROM app_users WHERE email = 'instructor@saintfrancis.edu'")
      .get() as { id: string };
    const tag = `contains-test-${Date.now()}`;
    const c1 = await client
      .from('courses')
      .insert({
        title: 'Contains Keep',
        slug: `keep-${crypto.randomUUID().slice(0, 8)}`,
        created_by: instructor.id,
        status: 'draft',
        level: 'beginner',
        metadata: { tag: 'other' }
      })
      .select()
      .single();
    const c2 = await client
      .from('courses')
      .insert({
        title: 'Contains Target',
        slug: `target-${crypto.randomUUID().slice(0, 8)}`,
        created_by: instructor.id,
        status: 'draft',
        level: 'beginner',
        metadata: { tag }
      })
      .select()
      .single();

    const id1 = (c1.data as { id: string }).id;
    const id2 = (c2.data as { id: string }).id;

    try {
      // Update using contains + changing a filtered column
      const upd = await client
        .from('courses')
        .update({ title: 'Contains Updated', status: 'archived' })
        .eq('status', 'draft')
        .contains('metadata', { tag })
        .select()
        .single();
      assert.equal(upd.error, null);
      assert.equal((upd.data as { id: string; title: string }).id, id2);
      assert.equal((upd.data as { title: string }).title, 'Contains Updated');

      // Verify c1 was NOT touched
      const check1 = await client.from('courses').select('title,status').eq('id', id1).single();
      assert.equal((check1.data as { title: string }).title, 'Contains Keep');
      assert.equal((check1.data as { status: string }).status, 'draft');

      // Delete using contains only deletes c2
      await client.from('courses').delete().contains('metadata', { tag });
      const stillExists = await client.from('courses').select('id').eq('id', id1).maybeSingle();
      const deletedRow = await client.from('courses').select('id').eq('id', id2).maybeSingle();
      assert.ok(stillExists.data);
      assert.equal(deletedRow.data, null);
    } finally {
      await client.from('courses').delete().eq('id', id1);
      await client.from('courses').delete().eq('id', id2);
    }
  });

  it('initializes progress_tracking table in SQLite', () => {
    const db = getSqliteDb();
    const row = db
      .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'progress_tracking'")
      .get() as { name?: string } | undefined;
    assert.equal(row?.name, 'progress_tracking');
  });
});
