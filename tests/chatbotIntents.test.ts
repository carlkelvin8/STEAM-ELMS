import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { FALLBACK_REPLY, getBotReply } from '../lib/chatbotIntents.ts';

describe('chatbotIntents', () => {
  it('returns password reset instructions instead of demo accounts', () => {
    const reply = getBotReply('How do I reset my password?');
    assert.ok(reply.includes('/reset-password'));
    assert.ok(!reply.includes('instructor@saintfrancis.edu'));
  });

  it('returns demo accounts when asked about demo login', () => {
    const reply = getBotReply('Demo accounts?');
    assert.ok(reply.includes('student@saintfrancis.edu'));
    assert.ok(reply.includes('instructor@saintfrancis.edu'));
    assert.ok(reply.includes('admin@saintfrancis.edu'));
  });

  it('returns AR Labs info for augmented reality queries', () => {
    const reply = getBotReply('Do you have AR Labs?');
    assert.ok(reply.includes('AR Solar System Explorer'));
  });

  it('returns fallback reply for unmatched queries', () => {
    assert.equal(getBotReply('xyzzy unknown topic'), FALLBACK_REPLY);
  });
});
