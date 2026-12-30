import test from 'node:test';
import assert from 'node:assert/strict';
import { createRateLimiter, isPrivateOrLoopbackIp, searchParamsSchema, validateAllowlistedUrl } from './security';

test('validateAllowlistedUrl allows verified HTTPS motion-design hosts', () => {
  const ok1 = validateAllowlistedUrl('https://api.openverse.org/v1/audio/?q=whoosh');
  assert.equal(ok1.valid, true);

  const ok2 = validateAllowlistedUrl('https://cdn.jsdelivr.net/npm/simple-icons@13/icons/apple.svg');
  assert.equal(ok2.valid, true);

  const ok3 = validateAllowlistedUrl('https://archive.org/advancedsearch.php?q=ambience');
  assert.equal(ok3.valid, true);

  const ok4 = validateAllowlistedUrl('https://commons.wikimedia.org/w/api.php?action=query');
  assert.equal(ok4.valid, true);

  const ok5 = validateAllowlistedUrl('https://api.dicebear.com/9.x/shapes/svg?seed=moven');
  assert.equal(ok5.valid, true);

  const ok6 = validateAllowlistedUrl('https://api.github.com/repos/gl-transitions/gl-transitions/contents/transitions');
  assert.equal(ok6.valid, true);

  const ok7 = validateAllowlistedUrl('https://www.thecolorapi.com/scheme?hex=1d4ed8');
  assert.equal(ok7.valid, true);
});

test('validateAllowlistedUrl blocks HTTP, localhost, private IPs, metadata, and unlisted hosts', () => {
  assert.equal(validateAllowlistedUrl('http://api.openverse.org/v1/audio/').valid, false);
  assert.equal(validateAllowlistedUrl('https://localhost:3000/api/v1/health').valid, false);
  assert.equal(validateAllowlistedUrl('https://127.0.0.1/secret').valid, false);
  assert.equal(validateAllowlistedUrl('https://169.254.169.254/latest/meta-data/').valid, false);
  assert.equal(validateAllowlistedUrl('https://10.0.0.1/internal').valid, false);
  assert.equal(validateAllowlistedUrl('https://evil.example.com/payload').valid, false);
  assert.equal(validateAllowlistedUrl('https://user:pass@api.openverse.org/').valid, false);
});

test('isPrivateOrLoopbackIp detects IPv4 and IPv6 private ranges', () => {
  assert.equal(isPrivateOrLoopbackIp('127.0.0.1'), true);
  assert.equal(isPrivateOrLoopbackIp('192.168.1.10'), true);
  assert.equal(isPrivateOrLoopbackIp('172.16.5.2'), true);
  assert.equal(isPrivateOrLoopbackIp('::1'), true);
  assert.equal(isPrivateOrLoopbackIp('8.8.8.8'), false);
});

test('searchParamsSchema validates bounds and rejects bad enums', () => {
  const valid = searchParamsSchema.safeParse({ category: 'sound', limit: '25', noKeyOnly: 'true' });
  assert.equal(valid.success, true);
  if (valid.success) {
    assert.equal(valid.data.limit, 25);
    assert.equal(valid.data.noKeyOnly, true);
  }

  const badCat = searchParamsSchema.safeParse({ category: 'invalid-category' });
  assert.equal(badCat.success, false);

  const badLimit = searchParamsSchema.safeParse({ limit: '9999' });
  assert.equal(badLimit.success, false);
});

test('createRateLimiter enforces max requests per window', () => {
  const rl = createRateLimiter({ windowMs: 1000, max: 2 });
  assert.equal(rl.check('1.2.3.4', 100).allowed, true);
  assert.equal(rl.check('1.2.3.4', 100).allowed, true);
  assert.equal(rl.check('1.2.3.4', 100).allowed, false);
  assert.equal(rl.check('1.2.3.4', 1200).allowed, true);
});
