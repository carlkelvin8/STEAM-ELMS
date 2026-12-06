import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { toCsv } from '../utils/csvExport.ts';

describe('csvExport', () => {
  it('formats rows and escapes commas, quotes, and newlines', () => {
    const rows = [
      { name: 'Alex, Rivera', role: 'student', note: 'Says "Hi"' },
      { name: 'Mark Silva', role: 'instructor', note: 'Line1\nLine2' }
    ];

    const csv = toCsv(rows, [
      { header: 'Name', accessor: (r) => r.name },
      { header: 'Role', accessor: (r) => r.role },
      { header: 'Note', accessor: (r) => r.note }
    ]);

    const lines = csv.split('\r\n');
    assert.equal(lines[0], 'Name,Role,Note');
    assert.equal(lines[1], '"Alex, Rivera",student,"Says ""Hi"""');
    assert.ok(lines[2].startsWith('Mark Silva,instructor,"Line1'));
  });
});
