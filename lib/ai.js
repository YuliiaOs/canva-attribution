/* Talks to the Anthropic Messages API (vision) directly from the browser to
   generate a title + 20 keywords for one image. */

const ANTHROPIC_API_URL = 'https://api.anthropic.com/v1/messages';
const ANTHROPIC_VERSION = '2023-06-01';

// Words the criteria hard-bans as keywords, covering the categories the
// brief defines. These are stripped from the AI's output even if it ignores
// the prompt instructions below. Kept deliberately narrow within each
// category — e.g. "icon", "drawing" or "art" stay allowed since they can be
// genuinely descriptive (the sample title "Hand Drawn Arrow Pointer" needs
// "drawn" to survive) — only the exact terms the brief names are listed
// here. "background" is intentionally absent: the brief allows it when the
// image actually IS a background, which only the prompt (not a static
// list) can judge. Discriminatory/offensive language and brand names have
// no fixed word list to enumerate safely here — those two categories are
// handled by instructing the model in the prompt instead.
const GENERIC_WORDS_BLOCKLIST = new Set([
  // file-format / meta noise
  'vector', 'vectors', 'illustration', 'illustrations', 'isolated', 'clipart',
  // meaningless or overly generic
  'element', 'elements', 'graphic', 'graphics', 'image', 'images', 'picture',
  'pictures', 'object', 'objects', 'thing', 'things', 'beautiful', 'awesome', 'best',
  // violence, trauma, cruelty
  'blood', 'bleed', 'bleeding', 'wound', 'wounds', 'injury', 'injuries', 'gore',
  'murder', 'suicide', 'abuse', 'torture', 'victim', 'victims', 'violent', 'violence',
  'weapon', 'weapons', 'attack', 'attacks', 'shoot', 'shooting', 'shootings',
  // alcohol / intoxication in the abstract — concrete objects like "wine",
  // "beer", "champagne", "cocktail", "bar", "wineglass", "celebration" are
  // deliberately NOT here, since those stay allowed when actually depicted
  'drunk', 'drunken', 'alcoholic', 'alcoholics', 'alcohol', 'addiction', 'intoxicated',
]);

function buildPrompt(hint, setTheme, existingTitle, existingKeywords) {
  // The set theme is only background context. Visual attribution of THIS
  // image stays the primary job, and a per-image hint outranks the theme.
  const themeBlock = setTheme && setTheme.trim()
    ? `\nSET THEME (background context only): this image is one of a whole set of illustrations, which the user describes as:\n"${setTheme.trim()}"\nUse this only as general background to help you interpret what you see (for example, to pick the right cultural or subject terms). The image itself remains the primary source of truth: keywords and title must describe what is actually visible in THIS image. Do not add words just because they appear in the theme if they are not depicted here. If a note about this exact image is given below, that note takes priority over the set theme.\n`
    : '';

  const hintBlock = hint && hint.trim()
    ? `\nIMPORTANT additional context provided by the user about this exact image — you MUST take it into account and describe/keyword the image from this angle:\n"${hint.trim()}"\n`
    : '';

  // The user may have already typed some keywords/title by hand before
  // asking for generation. Those words must survive — they are never
  // discarded or overwritten (app.js merges them back in afterwards no
  // matter what the model returns) — but the model should still both USE
  // them as a hint about the subject and top up only what's missing,
  // instead of wastefully regenerating a full 20/5 that then gets capped.
  const existingTitleText = (existingTitle || '').trim();
  const existingKeywordsList = existingKeywords || [];
  const remainingCount = Math.max(0, 20 - existingKeywordsList.length);
  const hasExisting = !!existingTitleText || existingKeywordsList.length > 0;
  const existingBlock = hasExisting
    ? `\nIMPORTANT — the user already started this image's metadata by hand before asking you to generate. Treat what they wrote as a strong hint about what the image depicts:\n${existingTitleText ? `- Title words already chosen: "${existingTitleText}"\n` : ''}${existingKeywordsList.length ? `- Keywords already chosen (${existingKeywordsList.length} of the 20 total): ${existingKeywordsList.join(', ')}\n` : ''}These words stay exactly as they are — do NOT repeat them in your response. In "keywords", return ONLY ${remainingCount > 0 ? `the ${remainingCount} additional NEW keyword(s) needed to reach 20 total` : 'an empty array (the list is already complete)'} — they still must follow every rule above for the combined list (e.g. still avoid banned-category words, still be single lowercase English words).${existingTitleText ? ' In "title", return the FULL title: the existing words above, followed by more words that fit naturally after them, 5 words total.' : ''}\n`
    : '';

  return `You are an expert stock-illustration metadata specialist preparing assets for upload to Canva's contributor library.

Look at the attached image and produce metadata in ENGLISH ONLY, following these rules exactly:

KEYWORDS (exactly 20):
- Provide exactly 20 keywords.
- Every keyword must be a SINGLE English word, lowercase, no punctuation.
- If a concept is naturally more than one word (e.g. "New Year"), split it into separate single-word keywords ("new", "year") instead of one multi-word keyword.
- Keywords must describe substance only: what is depicted (objects, characters, scene), the visual style (e.g. flat, cartoon, watercolor, line art, 3d, hand drawn), colors, the holiday/event/theme it relates to (if any), and typical use case or occasion.
- Do NOT include generic, non-descriptive filler words such as: vector, illustration, isolated, clipart, graphic, design, image, icon, art, drawing, artwork, white, background — UNLESS "background" genuinely applies because the image itself IS an abstract/design background or backdrop.
- No duplicate keywords.
- The FIRST 3 keywords in your list are the most important of all 20: they must precisely and unambiguously name what is depicted — maximally relevant and on-topic, no vague or borderline terms. If these 3 words were the ONLY keywords attached to the image, someone searching by subject must still be able to find it easily.
- Never use words from these banned categories, no matter what the image shows:
  1. Meaningless or overly generic terms (e.g. element, graphic, image, picture, object, thing, beautiful, awesome, best).
  2. Violence, trauma, or cruelty (e.g. blood, bleed, bleeding, wound, injury, gore, murder, suicide, abuse, torture, victim, violent, weapon, attack, shoot, shooting) — even if something like that is visible, do not name it with these specific words.
  3. Offensive or discriminatory language: slurs or demeaning names for people; racist or ethnic insults; discriminatory terms; words mocking age, appearance, religion, gender, disability, or sexual orientation; language that promotes hatred or violence.
  4. Alcohol or intoxication in the abstract (e.g. drunk, drunken, alcoholic, alcohol, addiction, intoxicated). Concrete objects actually shown in the image stay fine: wine, beer, champagne, cocktail, bar, wineglass, celebration.
  5. Brand names or intellectual property — no company, product, or trademarked character names.

TITLE:
- The title MUST be built from the first 3 keywords above (the ones that precisely name what's depicted), plus exactly 2 more relevant, content-related words — 5 words total. Use fewer than 5 only if the image truly cannot support 5 distinct meaningful words, but never drop any of the first 3 keywords and never exceed 5 words.
- Together these words must be maximally relevant and specific: the exact terms someone would type into a search box to find precisely THIS image and (as close to) nothing else. Think "if a buyer searched only these 5 words, would this image be the obvious match?" Prefer the most distinctive, concrete nouns/descriptors over safe-but-vague ones.
- Do NOT include articles, prepositions, conjunctions, or other filler/connective words.
- Capitalize the first letter of every word (Title Case).
- Example: "Hand Drawn Arrow Pointer".
${themeBlock}${hintBlock}${existingBlock}
Respond with ONLY a valid JSON object, no markdown, no code fences, no explanation, in exactly this shape:
{"title": "Example Title Here", "keywords": ["word1", "word2", "... ${hasExisting ? remainingCount : 20} words total"]}`;
}

function toTitleCase(words) {
  return words
    .filter(Boolean)
    .slice(0, 5)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(' ');
}

function normalizeKeywords(rawKeywords) {
  const out = [];
  const seen = new Set();
  for (const raw of (rawKeywords || [])) {
    const parts = String(raw).toLowerCase().trim().split(/[\s,\/-]+/).filter(Boolean);
    for (const p of parts) {
      const word = p.replace(/[^a-z0-9]/g, '');
      if (!word || seen.has(word) || GENERIC_WORDS_BLOCKLIST.has(word)) continue;
      seen.add(word);
      out.push(word);
    }
  }
  return out.slice(0, 20);
}

function normalizeTitle(rawTitle, keywords) {
  let words = String(rawTitle || '').trim().split(/\s+/).filter(Boolean);
  const STOPWORDS = new Set(['a', 'an', 'the', 'of', 'for', 'and', 'with', 'in', 'on', 'to']);
  words = words.filter((w) => !STOPWORDS.has(w.toLowerCase()));
  if (words.length === 0 && keywords && keywords.length) {
    words = keywords.filter((k) => !GENERIC_WORDS_BLOCKLIST.has(k)).slice(0, 5);
  }
  return toTitleCase(words);
}

function parseAiJson(text) {
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start === -1 || end === -1) throw new Error(t('error.noJson'));
  const parsed = JSON.parse(text.slice(start, end + 1));
  const keywords = normalizeKeywords(parsed.keywords);
  const title = normalizeTitle(parsed.title, keywords);
  return { title, keywords };
}

/**
 * @param {{apiKey:string, model:string, base64:string, mediaType:string, hint:string, setTheme?:string, existingTitle?:string, existingKeywords?:string[]}} opts
 * @returns {Promise<{title:string, keywords:string[]}>}
 */
async function generateMetadataForImage(opts) {
  const { apiKey, model, base64, mediaType, hint, setTheme, existingTitle, existingKeywords } = opts;
  if (!apiKey) throw new Error(t('error.noApiKey'));

  const response = await fetch(ANTHROPIC_API_URL, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': ANTHROPIC_VERSION,
      'anthropic-dangerous-direct-browser-access': 'true',
    },
    body: JSON.stringify({
      model,
      max_tokens: 1024,
      messages: [{
        role: 'user',
        content: [
          { type: 'image', source: { type: 'base64', media_type: mediaType, data: base64 } },
          { type: 'text', text: buildPrompt(hint, setTheme, existingTitle, existingKeywords) },
        ],
      }],
    }),
  });

  if (!response.ok) {
    let detail = '';
    try { detail = (await response.json()).error?.message || ''; } catch (e) { /* ignore */ }
    throw new Error(t('error.aiRequestFailed', { status: response.status, detail: detail || response.statusText }));
  }

  const data = await response.json();
  const text = (data.content || []).map((b) => b.text || '').join('\n');
  return parseAiJson(text);
}
