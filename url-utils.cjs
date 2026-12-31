// Remove punctuation from the surrounding text without breaking balanced
// brackets in paths, queries, or IPv6 hosts.
function trimShareText(url) {
  const balance = { ')': 0, ']': 0, '}': 0 };
  const closer = { '(': ')', '[': ']', '{': '}' };
  for (const char of url) {
    if (closer[char]) balance[closer[char]]++;
    else if (char in balance) balance[char]--;
  }

  let end = url.length;
  while (end > 0) {
    const char = url[end - 1];
    if (balance[char] < 0) balance[char]++;
    else if (!'.,;'.includes(char)) break;
    end--;
  }
  return url.slice(0, end);
}

function extractUrl(input) {
  const value = String(input || '').trim();
  const markdown = value.match(/^\[[^\]]+\]\((https?:\/\/[^\s<>"]+)\)$/i);
  if (markdown) return markdown[1];

  const absolute = value.match(/https?:\/\/[^\s<>"'，。！？；：、【】（）“”‘’「」]+/i);
  if (absolute) return trimShareText(absolute[0]);

  const bare = value.match(/(?<![a-z0-9._@-])(?:www\.)?(?:v\.douyin\.com|douyin\.com|youtu\.be|youtube\.com|bilibili\.com|b23\.tv|tiktok\.com|instagram\.com)\/[^\s<>"'，。！？；：、【】（）“”‘’「」]+/i);
  if (bare) return 'https://' + trimShareText(bare[0]);
  return value;
}

function normalizeUrl(input) {
  const url = extractUrl(input);
  let parsed;
  try { parsed = new URL(url); }
  catch (_) { return url; }
  if (/^(?:www\.)?douyin\.com$/i.test(parsed.hostname)) {
    const modalId = parsed.searchParams.get('modal_id');
    if (/^\d+$/.test(modalId || '')) return `https://www.douyin.com/video/${modalId}`;
  }
  if (/^youtu\.be$/i.test(parsed.hostname)) {
    const id = parsed.pathname.slice(1);
    if (!id) return url;
    return `https://www.youtube.com/watch?v=${encodeURIComponent(id)}`;
  }
  return url;
}

module.exports = { extractUrl, normalizeUrl };
