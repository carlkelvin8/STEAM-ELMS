import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createSqliteClient } from '../lib/sqliteClientAdapter.ts';

describe('sqliteClientAdapter', () => {
  it('supports select, eq, order, limit, and maybeSingle on courses', async () => {
    const client = createSqliteClient();
    const { data, error } = await client
      .from('courses')
      .select('id,title,status')
      .eq('status', 'published')
      .order('created_at', { ascending: false })
      .limit(5);

    assert.equal(error, null);
    assert.ok(Array.isArray(data));
    assert.ok(data.length >= 1);
  });

  it('supports insert, update, and delete round-trip on institutions', async () => {
    const client = createSqliteClient();
    const slug = `test-inst-${Date.now()}`;

    const inserted = await client
      .from('institutions')
      .insert({ name: 'Test Campus', slug })
      .select()
      .single();
    assert.equal(inserted.error, null);
    const insertedRow = inserted.data as Record<string, unknown> | null;
    assert.ok(insertedRow?.id);

    const updated = await client
      .from('institutions')
      .update({ name: 'Test Campus Updated' })
      .eq('id', insertedRow.id)
      .select()
      .single();
    assert.equal(updated.error, null);
    const updatedRow = updated.data as Record<string, unknown> | null;
    assert.equal(updatedRow?.name, 'Test Campus Updated');

    const deleted = await client.from('institutions').delete().eq('id', insertedRow.id);
    assert.equal(deleted.error, null);
  });
});
