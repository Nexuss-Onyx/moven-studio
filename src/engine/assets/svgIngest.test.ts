import assert from 'node:assert/strict';
import test from 'node:test';
import { ingestSvgToMv2Paths } from './svgIngest';

test('ingestSvgToMv2Paths strips XSS scripts, event handlers, foreignObject, and external hrefs', () => {
  const malicious = `
    <?xml version="1.0"?>
    <!DOCTYPE svg [<!ENTITY xxe SYSTEM "file:///etc/passwd">]>
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" onload="alert(1)">
      <script>fetch('https://evil.test')</script>
      <foreignObject width="100" height="100"><iframe src="https://evil.test"></iframe></foreignObject>
      <style>@import url('https://evil.test/x.css'); .a { fill: url('https://evil.test/p.svg#g'); }</style>
      <a xlink:href="javascript:alert(2)"><rect x="10" y="10" width="100" height="100" rx="16" onclick="boom()" fill="#1B4332"/></a>
      <circle cx="60" cy="60" r="22" fill="url(#localGrad)" />
    </svg>
  `;
  const result = ingestSvgToMv2Paths(malicious, { targetSize: 200 });
  assert.ok(!/<script/i.test(result.sanitizedSvg), 'script must be stripped');
  assert.ok(!/<foreignObject/i.test(result.sanitizedSvg), 'foreignObject must be stripped');
  assert.ok(!/<iframe/i.test(result.sanitizedSvg), 'iframe must be stripped');
  assert.ok(!/onload=/i.test(result.sanitizedSvg), 'onload must be stripped');
  assert.ok(!/onclick=/i.test(result.sanitizedSvg), 'onclick must be stripped');
  assert.ok(!/javascript:/i.test(result.sanitizedSvg), 'javascript: URI must be stripped');
  assert.ok(!/@import/i.test(result.sanitizedSvg), '@import must be stripped');
  assert.ok(!/DOCTYPE/i.test(result.sanitizedSvg), 'DOCTYPE must be stripped');
  assert.ok(result.sanitizedSvg.includes('url(#localGrad)'), 'safe local fragment ref preserved');
  assert.ok(result.strippedCount >= 5);
  assert.equal(result.paths.length, 2, 'rect + circle extracted as morphable paths');
  for (const d of result.paths) {
    assert.ok(!d.includes('NaN'), `no NaN in path: ${d}`);
  }
});

test('ingestSvgToMv2Paths converts all basic primitives and preserves viewBox proportions', () => {
  const svg = `
    <svg viewBox="0 0 200 100">
      <rect x="10" y="10" width="40" height="20"/>
      <circle cx="80" cy="50" r="15"/>
      <ellipse cx="120" cy="50" rx="20" ry="10"/>
      <line x1="150" y1="20" x2="180" y2="80"/>
      <polyline points="10,90 40,70 70,90"/>
      <polygon points="100,80 120,60 140,80"/>
      <path d="M160 20 Q180 50 160 80 Z"/>
    </svg>
  `;
  const res = ingestSvgToMv2Paths(svg, { targetSize: 100 });
  assert.equal(res.viewBox.width, 200);
  assert.equal(res.viewBox.height, 100);
  assert.equal(res.paths.length, 7);
  for (const p of res.paths) {
    assert.ok(p.startsWith('M'), `path should start with M: ${p}`);
    assert.ok(!p.includes('NaN'));
  }
});
