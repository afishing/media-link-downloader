import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { normalizeUrl } = require('../url-utils.cjs');

assert.equal(
  normalizeUrl('8.20 01/03 j@p.dA yGV:/ :4pm 我原本没想降维打击 https://v.douyin.com/Grwk38hJwSU/ 复制此链接，打开抖音观看！'),
  'https://v.douyin.com/Grwk38hJwSU/'
);
assert.equal(
  normalizeUrl('复制这段文案\n打开抖音观看\nhttps://v.douyin.com/Grwk38hJwSU/'),
  'https://v.douyin.com/Grwk38hJwSU/'
);
assert.equal(
  normalizeUrl('https://www.douyin.com/jingxuan?modal_id=7673858521674635903'),
  'https://www.douyin.com/video/7673858521674635903'
);
assert.equal(
  normalizeUrl('[视频](https://youtu.be/QbvY3_dLrkE?si=test)'),
  'https://www.youtube.com/watch?v=QbvY3_dLrkE'
);

// Wrapping punctuation belongs to the post. Balanced parentheses can be part
// of the destination itself, including in an inline Markdown link.
assert.equal(normalizeUrl('看这里【https://b23.tv/abc】'), 'https://b23.tv/abc');
assert.equal(normalizeUrl('分享（youtu.be/QbvY3_dLrkE）'), 'https://www.youtube.com/watch?v=QbvY3_dLrkE');
assert.equal(normalizeUrl('试试“https://example.org/a_(b)”'), 'https://example.org/a_(b)');
assert.equal(normalizeUrl('see (https://example.org/a_(b)).'), 'https://example.org/a_(b)');
assert.equal(normalizeUrl('链接 [视频](https://example.org/a_(b)) 在这里'), 'https://example.org/a_(b)');
assert.equal(normalizeUrl('https://example.org/watch?q=one%29&x=2'), 'https://example.org/watch?q=one%29&x=2');
assert.equal(normalizeUrl('https://[::1]'), 'https://[::1]');
assert.equal(normalizeUrl('notyoutube.com/watch?v=abc'), 'notyoutube.com/watch?v=abc');
assert.equal(normalizeUrl('https://youtu.be/'), 'https://youtu.be/');

console.log('URL normalization tests passed');
