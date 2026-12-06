import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { parseBulkUsersCsv } from '../lib/csvUserImport.ts';

describe('parseBulkUsersCsv', () => {
  it('parses valid rows with header and defaults empty role to student', () => {
    const csv = [
      'firstName,lastName,email,role',
      'Alex,Rivera,alex.rivera@saintfrancis.edu,student',
      'Elena,Santos,ELENA@saintfrancis.edu,instructor',
      'Noah,Cruz,noah@saintfrancis.edu,'
    ].join('\n');

    const result = parseBulkUsersCsv(csv);
    assert.equal(result.rows.length, 3);
    assert.equal(result.errorCount, 0);
    assert.equal(result.validUsers.length, 3);
    assert.equal(result.validUsers[1].email, 'elena@saintfrancis.edu');
    assert.equal(result.validUsers[1].role, 'instructor');
    assert.equal(result.validUsers[2].role, 'student');
  });

  it('flags invalid emails, missing names, invalid roles, and duplicate CSV emails', () => {
    const csv = [
      'first_name,last_name,email,role',
      'Mia,Chen,mia@saintfrancis.edu,student',
      'Mia,Chen,mia@saintfrancis.edu,student',
      ',Lee,bad-email,superadmin'
    ].join('\n');

    const result = parseBulkUsersCsv(csv);
    assert.equal(result.rows.length, 3);
    assert.equal(result.validUsers.length, 1);
    assert.equal(result.errorCount, 2);
    assert.equal(result.rows[1].valid, false);
    assert.match(result.rows[1].error ?? '', /Duplicate email/);
    assert.equal(result.rows[2].valid, false);
    assert.match(result.rows[2].error ?? '', /Missing firstName/);
    assert.match(result.rows[2].error ?? '', /Invalid email/);
    assert.match(result.rows[2].error ?? '', /Invalid role/);
  });
});
