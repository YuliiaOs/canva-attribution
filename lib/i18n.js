/* UI language dictionary + tiny translation helper. Loaded before every
   other script, so any lib (including the metadata writers, which throw
   user-facing error messages) can call t() safely.

   Note: this only translates the tool's own interface. The AI prompt and
   the generated Title/Keywords stay English on purpose — that's a rule of
   the attribution criteria, not a UI-language setting. The CSV header row
   (filename,title,keywords,Artist,locale,description) is a fixed schema
   Canva expects and is likewise never translated. */

const translations = {
  uk: {
    'app.subtitle': 'Генерація ключових слів і назв для зображень перед завантаженням на Canva',
    'help.title': 'Як користуватися',
    'settings.title': 'Налаштування',

    'dropzone.cta': 'Натисніть, щоб додати файли',
    'dropzone.rest': ' або перетягніть сюди jpeg, png чи svg',

    'theme.label': "Тема сету (необов'язково)",
    'theme.placeholder': 'Наприклад: набір з українськими традиційними елементами — вишивка, рушники, віночки',
    'theme.hint': 'AI враховуватиме це як загальний фон для всіх зображень, але головною лишається візуальна атрибуція кожної картинки.',

    'toolbar.generate': '✨ Згенерувати',
    'toolbar.save': '💾 Зберегти дані',
    'toolbar.csv': '📄 CSV для SVG',
    'toolbar.zip': '⬇ Завантажити (ZIP)',
    'toolbar.delete': '🗑 Видалити',
    'toolbar.targetHint.empty': 'Оберіть зображення, щоб виконати дію',
    'toolbar.targetHint.selected': 'Дії застосовуються до обраних ({n})',
    'toolbar.selectionCount': 'Обрано: {n} / {total}',

    'emptyState.text': 'Тут поки немає зображень. Додайте jpeg, png або svg файли вище.',

    'settings.modalTitle': 'Налаштування',
    'settings.hint': 'Ключ API зберігається лише у вашому браузері (localStorage) і надсилається напряму до Anthropic — більше нікуди.',
    'settings.apiKeyLabel': 'Anthropic API-ключ',
    'settings.toggleApiKeyTitle': 'Показати/сховати',
    'settings.apiKeyHelpSummary': 'Не знаєте, де взяти ключ? Показати інструкцію',
    'settings.apiKeyHelpStep1': 'Перейдіть на <a href="https://console.anthropic.com/settings/keys" target="_blank" rel="noopener">console.anthropic.com</a> і зареєструйтесь або увійдіть.',
    'settings.apiKeyHelpStep2': 'Відкрийте розділ «API Keys» у бічному меню.',
    'settings.apiKeyHelpStep3': 'Натисніть «Create Key», дайте назву й скопіюйте значення — воно показується лише один раз.',
    'settings.apiKeyHelpStep4': 'У розділі «Billing» поповніть баланс — без цього ключ не працюватиме (API платний, оплата за фактичне використання).',
    'settings.apiKeyHelpStep5': 'Вставте скопійований ключ у поле вище.',
    'settings.modelLabel': 'Модель',
    'settings.modelSonnet': 'Claude Sonnet 5 (рекомендовано)',
    'settings.modelOpus': 'Claude Opus 5 (точніше, повільніше/дорожче)',
    'settings.modelHaiku': 'Claude Haiku 4.5 (швидше/дешевше)',
    'settings.artistLabel': "Ім'я автора / Artist (для CSV та метаданих)",
    'settings.artistPlaceholder': 'Наприклад: Taras Shevchenko',
    'settings.promptSummary': 'Правила атрибуції (промпт для ШІ) — змінити під себе',
    'settings.promptHint': 'Це правила, за якими ШІ підбирає Title і ключові слова. Можна дописати свої слова, заборонити інші або змінити будь-яку вимогу. У тексті працюють підстановки <code>{COUNT}</code> (кількість ключових слів), <code>{TITLE_MAX}</code> (макс. слів у Title) і <code>{TITLE_EXTRA}</code> (слів у Title понад перші 3 ключові). Відповідь ШІ завжди мусить лишатись англійською.',
    'settings.keywordCountLabel': 'Ключових слів',
    'settings.titleMaxLabel': 'Макс. слів у Title',
    'settings.useBlocklistLabel': 'Додатково вирізати стандартний список заборонених слів з відповіді ШІ (vector, image, blood, alcohol тощо). Вимкніть, якщо ваші правила дозволяють такі слова.',
    'settings.promptReset': '↺ Скинути до стандартних',
    'toast.promptReset': 'Стандартні правила відновлено — натисніть «Зберегти».',
    'settings.cancel': 'Скасувати',
    'settings.save': 'Зберегти',

    'help.modalTitle': 'Як користуватися інструментом',
    'help.item1': '<strong>1. Додайте файли.</strong> Перетягніть або оберіть jpeg, png чи svg у зону вгорі.',
    'help.item2': "<strong>2. Тема сету і підказки для AI (необов'язково).</strong> Загальне поле «Тема сету» над кнопками — коротко про що весь набір: AI враховуватиме це як фон для кожної картинки, але головною лишається візуальна атрибуція. Поле над окремим зображенням — уточнення саме для цієї картинки (ракурс, контекст) і воно важливіше за загальну тему.",
    'help.item3': '<strong>3. Оберіть файли чекбоксами.</strong> Це головне правило: усі кнопки дій (Згенерувати, Зберегти дані, CSV для SVG, Завантажити ZIP, Видалити) працюють <u>тільки</u> з тими файлами, які позначені чекбоксом. Нічого не обрано — жодна кнопка нічого не зробить. Чекбокс зверху біля «Обрано: X / Y» вибирає/знімає виділення з усіх одразу.',
    'help.item4': "<strong>4. Згенерувати.</strong> AI аналізує зображення (і вашу підказку, якщо є) та підбирає Title (до 5 слів) і 20 ключових слів англійською за встановленими правилами атрибуції.",
    'help.item5': "<strong>5. Відредагуйте вручну.</strong> Title і ключові слова можна змінювати як завгодно. Лічильники під полями показують, скільки слів уже введено (червоним — якщо забагато). Якщо дописати слово, яке вже є у списку, і поставити кому — дублікат зникне сам.",
    'help.item6': '<strong>6. Зберегти дані.</strong> Записує Title/Keywords прямо у метадані файлу (XMP у SVG; XMP + IPTC у JPEG; XMP + текстові чанки у PNG). На картці з\'являється кнопка «Завантажити».',
    'help.item7': '<strong>7. CSV для SVG.</strong> Формує файл <code>canva-дата-час.csv</code> для завантаження на Canva — тільки для обраних SVG-файлів.',
    'help.item8': '<strong>8. Завантажити (ZIP).</strong> Записує метадані в усі обрані файли та скачує їх одним архівом разом із CSV (якщо серед обраних є SVG).',
    'help.item9': '<strong>9. Видалити.</strong> Прибирає обрані картки зі сторінки (з поточної сесії інструменту) — файлів на диску не торкається.',
    'help.itemSettings': '<strong>⚙️ Налаштування.</strong> Тут додається Anthropic API-ключ (зберігається лише у вашому браузері й нікуди, крім Anthropic, не надсилається), обирається модель і вказується ім\'я автора (Artist) для CSV та метаданих. Там же можна змінити правила атрибуції (промпт для ШІ), кількість ключових слів і довжину Title, а кнопка «Скинути до стандартних» повертає початкові правила.',
    'help.close': 'Зрозуміло',

    'card.hintLabel': "Контекстна підказка для AI (необов'язково)",
    'card.hintPlaceholder': 'Наприклад: це стилізована сніжинка у формі зірки...',
    'card.removeTitle': 'Видалити',
    'card.generate': '✨ Згенерувати',
    'card.download': '⬇ Завантажити',
    'card.titleLabel': 'Title (до {n} слів)',
    'card.titlePlaceholder': "Title з'явиться тут...",
    'card.keywordsLabel': 'Ключові слова ({n}, англійською, через кому)',
    'card.keywordsPlaceholder': "Ключові слова з'являться тут...",

    'bulk.heading': 'Масові дії для обраних',
    'bulk.titleLabel': 'Title',
    'bulk.titlePlaceholder': 'Слово чи фраза...',
    'bulk.addTitle': '➕ Додати до Title',
    'bulk.clearTitle': '🗑 Очистити Title',
    'bulk.keywordsLabel': 'Keywords',
    'bulk.keywordsPlaceholder': 'слово1, слово2...',
    'bulk.addKeywords': '➕ Додати ключові слова',
    'bulk.clearKeywords': '🗑 Очистити Keywords',

    'status.idle': 'не оброблено',
    'status.generating': 'генерується…',
    'status.done': 'готово',
    'status.error': 'помилка',
    'status.saved': 'збережено ✓',

    'toast.settingsSaved': 'Налаштування збережено.',
    'toast.addFileFailed': 'Не вдалося додати "{name}": {error}',
    'toast.skippedFiles': 'Пропущено файлів з непідтримуваним форматом: {n}. Підтримуються jpg, png, svg.',
    'toast.selectAtLeastOne': 'Оберіть хоча б одне зображення (чекбоксом).',
    'toast.dataSaved': 'Дані записано у метадані: {n} файл(ів). Тепер їх можна завантажити.',
    'toast.removed': 'Видалено зі сторінки: {n} файл(ів).',
    'toast.needApiKey': 'Спершу додайте API-ключ у налаштуваннях.',
    'toast.generatedFailed': 'Готово, але {failed} з {total} завершились з помилкою.',
    'toast.generatedOk': 'Згенеровано для {n} зображень.',
    'toast.noSvgSelected': 'Серед обраних немає SVG-файлів для CSV.',
    'toast.csvGenerated': 'CSV сформовано для {n} SVG-файл(ів).',
    'toast.jszipMissing': "Бібліотека JSZip не завантажилась (перевірте інтернет-з'єднання).",
    'toast.zipPartialFail': '{n} файл(ів) не вдалося обробити, вони не потраплять у ZIP.',
    'toast.zipBuilding': 'Формування ZIP-архіву…',
    'toast.zipReady': 'ZIP готовий: {n} файл(ів).',
    'toast.saveMetaFailed': 'Не вдалося зберегти метадані: {error}',
    'toast.bulkNeedInput': 'Спершу впишіть слово чи фразу в поле.',
    'toast.bulkTitleAdded': 'Додано до Title у {n} зображень.',
    'toast.bulkTitleCleared': 'Title очищено у {n} зображень.',
    'toast.bulkKeywordsAdded': 'Ключові слова додано у {n} зображень.',
    'toast.bulkKeywordsCleared': 'Ключові слова очищено у {n} зображень.',

    'error.invalidSvg': 'Не вдалося розпарсити SVG: файл пошкоджений або не є коректним XML.',
    'error.invalidPng': 'Файл не є коректним PNG.',
    'error.invalidJpeg': 'Файл не є коректним JPEG.',
    'error.imageLoadFailed': 'Не вдалося завантажити зображення для аналізу.',
    'error.noApiKey': 'Не вказано API-ключ. Відкрийте налаштування та додайте ключ Anthropic.',
    'error.noJson': 'AI не повернув очікуваний JSON.',
    'error.aiRequestFailed': 'Помилка AI-запиту ({status}): {detail}',
  },

  en: {
    'app.subtitle': 'Generate keywords and titles for images before uploading to Canva',
    'help.title': 'How to use',
    'settings.title': 'Settings',

    'dropzone.cta': 'Click to add files',
    'dropzone.rest': ' or drag jpeg, png or svg files here',

    'theme.label': 'Set theme (optional)',
    'theme.placeholder': 'e.g. a set of Ukrainian traditional elements — embroidery, rushnyky, flower wreaths',
    'theme.hint': 'The AI treats this as general background for all images, but the visual attribution of each picture stays the priority.',

    'toolbar.generate': '✨ Generate',
    'toolbar.save': '💾 Save Data',
    'toolbar.csv': '📄 CSV for SVG',
    'toolbar.zip': '⬇ Download (ZIP)',
    'toolbar.delete': '🗑 Delete',
    'toolbar.targetHint.empty': 'Select images to perform an action',
    'toolbar.targetHint.selected': 'Actions apply to the selected ({n})',
    'toolbar.selectionCount': 'Selected: {n} / {total}',

    'emptyState.text': 'No images yet. Add jpeg, png or svg files above.',

    'settings.modalTitle': 'Settings',
    'settings.hint': "The API key is stored only in your browser (localStorage) and sent directly to Anthropic — nowhere else.",
    'settings.apiKeyLabel': 'Anthropic API key',
    'settings.toggleApiKeyTitle': 'Show/hide',
    'settings.apiKeyHelpSummary': "Don't know where to get a key? Show instructions",
    'settings.apiKeyHelpStep1': 'Go to <a href="https://console.anthropic.com/settings/keys" target="_blank" rel="noopener">console.anthropic.com</a> and sign up or log in.',
    'settings.apiKeyHelpStep2': 'Open the "API Keys" section in the side menu.',
    'settings.apiKeyHelpStep3': 'Click "Create Key", give it a name, and copy the value — it\'s shown only once.',
    'settings.apiKeyHelpStep4': 'Add credit under "Billing" — without it the key won\'t work (the API is paid, billed by actual usage).',
    'settings.apiKeyHelpStep5': 'Paste the copied key into the field above.',
    'settings.modelLabel': 'Model',
    'settings.modelSonnet': 'Claude Sonnet 5 (recommended)',
    'settings.modelOpus': 'Claude Opus 5 (more accurate, slower/pricier)',
    'settings.modelHaiku': 'Claude Haiku 4.5 (faster/cheaper)',
    'settings.artistLabel': 'Author name / Artist (for CSV and metadata)',
    'settings.artistPlaceholder': 'e.g. Taras Shevchenko',
    'settings.promptSummary': 'Attribution rules (AI prompt) — customize',
    'settings.promptHint': 'These are the rules the AI follows to pick the Title and keywords. Add your own words, ban others, or change any requirement. Placeholders work in the text: <code>{COUNT}</code> (number of keywords), <code>{TITLE_MAX}</code> (max Title words) and <code>{TITLE_EXTRA}</code> (Title words beyond the first 3 keywords). The AI\'s output must stay in English.',
    'settings.keywordCountLabel': 'Keywords per image',
    'settings.titleMaxLabel': 'Max Title words',
    'settings.useBlocklistLabel': 'Also strip the built-in list of banned words from the AI\'s answer (vector, image, blood, alcohol, etc.). Turn off if your rules allow such words.',
    'settings.promptReset': '↺ Reset to default',
    'toast.promptReset': 'Default rules restored — click "Save" to apply.',
    'settings.cancel': 'Cancel',
    'settings.save': 'Save',

    'help.modalTitle': 'How to use the tool',
    'help.item1': '<strong>1. Add files.</strong> Drag in or select jpeg, png, or svg in the zone above.',
    'help.item2': "<strong>2. Set theme and hints for the AI (optional).</strong> The general \"Set theme\" field above the buttons says briefly what the whole set is about: the AI treats it as background for every picture, but visual attribution stays the priority. The field above an individual image is a note for that picture only (angle, context) and outranks the general theme.",
    'help.item3': '<strong>3. Select files with checkboxes.</strong> This is the key rule: every action button (Generate, Save Data, CSV for SVG, Download ZIP, Delete) works <u>only</u> on files marked with a checkbox. Nothing selected — no button does anything. The checkbox next to "Selected: X / Y" at the top selects/deselects everything at once.',
    'help.item4': "<strong>4. Generate.</strong> The AI analyzes the image (and your hint, if any) and produces a Title (up to 5 words) and 20 English keywords following the attribution rules.",
    'help.item5': "<strong>5. Edit by hand.</strong> Title and keywords can be changed freely. The counters under the fields show how many words you've entered (red if too many). Type a word that's already in the list and add a comma — the duplicate removes itself.",
    'help.item6': '<strong>6. Save Data.</strong> Writes the Title/Keywords directly into the file\'s metadata (XMP in SVG; XMP + IPTC in JPEG; XMP + text chunks in PNG). A "Download" button appears on the card.',
    'help.item7': '<strong>7. CSV for SVG.</strong> Builds a <code>canva-date-time.csv</code> file for uploading to Canva — only for the selected SVG files.',
    'help.item8': '<strong>8. Download (ZIP).</strong> Writes metadata into all selected files and downloads them as one archive, together with the CSV (if any selected files are SVG).',
    'help.item9': "<strong>9. Delete.</strong> Removes the selected cards from the page (this tool session only) — files on disk are untouched.",
    'help.itemSettings': '<strong>⚙️ Settings.</strong> Add your Anthropic API key here (stored only in your browser, sent nowhere but Anthropic), pick a model, and set an author name (Artist) for CSV and metadata. You can also edit the attribution rules (the AI prompt), the number of keywords and the Title length there; "Reset to default" restores the original rules.',
    'help.close': 'Got it',

    'card.hintLabel': 'Context hint for AI (optional)',
    'card.hintPlaceholder': 'e.g.: this is a stylized star-shaped snowflake...',
    'card.removeTitle': 'Delete',
    'card.generate': '✨ Generate',
    'card.download': '⬇ Download',
    'card.titleLabel': 'Title (up to {n} words)',
    'card.titlePlaceholder': 'Title will appear here...',
    'card.keywordsLabel': 'Keywords ({n}, in English, comma-separated)',
    'card.keywordsPlaceholder': 'Keywords will appear here...',

    'bulk.heading': 'Bulk actions for the selected',
    'bulk.titleLabel': 'Title',
    'bulk.titlePlaceholder': 'A word or phrase...',
    'bulk.addTitle': '➕ Add to Title',
    'bulk.clearTitle': '🗑 Clear Title',
    'bulk.keywordsLabel': 'Keywords',
    'bulk.keywordsPlaceholder': 'word1, word2...',
    'bulk.addKeywords': '➕ Add Keywords',
    'bulk.clearKeywords': '🗑 Clear Keywords',

    'status.idle': 'not processed',
    'status.generating': 'generating…',
    'status.done': 'done',
    'status.error': 'error',
    'status.saved': 'saved ✓',

    'toast.settingsSaved': 'Settings saved.',
    'toast.addFileFailed': 'Failed to add "{name}": {error}',
    'toast.skippedFiles': 'Skipped unsupported files: {n}. Supported: jpg, png, svg.',
    'toast.selectAtLeastOne': 'Select at least one image (checkbox).',
    'toast.dataSaved': 'Metadata written to {n} file(s). You can now download them.',
    'toast.removed': 'Removed from page: {n} file(s).',
    'toast.needApiKey': 'First add an API key in settings.',
    'toast.generatedFailed': 'Done, but {failed} of {total} failed.',
    'toast.generatedOk': 'Generated for {n} image(s).',
    'toast.noSvgSelected': 'No SVG files among the selected for CSV.',
    'toast.csvGenerated': 'CSV generated for {n} SVG file(s).',
    'toast.jszipMissing': 'The JSZip library failed to load (check your internet connection).',
    'toast.zipPartialFail': "{n} file(s) couldn't be processed and won't be included in the ZIP.",
    'toast.zipBuilding': 'Building ZIP archive…',
    'toast.zipReady': 'ZIP ready: {n} file(s).',
    'toast.saveMetaFailed': 'Failed to save metadata: {error}',
    'toast.bulkNeedInput': 'Type a word or phrase in the field first.',
    'toast.bulkTitleAdded': 'Added to Title on {n} image(s).',
    'toast.bulkTitleCleared': 'Title cleared on {n} image(s).',
    'toast.bulkKeywordsAdded': 'Keywords added on {n} image(s).',
    'toast.bulkKeywordsCleared': 'Keywords cleared on {n} image(s).',

    'error.invalidSvg': "Couldn't parse the SVG: the file is corrupted or not valid XML.",
    'error.invalidPng': 'The file is not a valid PNG.',
    'error.invalidJpeg': 'The file is not a valid JPEG.',
    'error.imageLoadFailed': 'Failed to load the image for analysis.',
    'error.noApiKey': 'No API key set. Open settings and add your Anthropic key.',
    'error.noJson': "The AI didn't return the expected JSON.",
    'error.aiRequestFailed': 'AI request error ({status}): {detail}',
  },
};

let currentLang = 'uk';

function loadLang() {
  try {
    const saved = localStorage.getItem('cat_lang');
    if (saved === 'en' || saved === 'uk') currentLang = saved;
  } catch (e) { /* localStorage unavailable */ }
  return currentLang;
}

function setLang(lang) {
  currentLang = (lang === 'en') ? 'en' : 'uk';
  try { localStorage.setItem('cat_lang', currentLang); } catch (e) { /* ignore */ }
}

/**
 * Looks up a UI string in the current language, falling back to Ukrainian,
 * then the key itself, and substitutes {placeholders} from `vars`.
 */
function t(key, vars) {
  const dict = translations[currentLang] || translations.uk;
  let str = dict[key] != null ? dict[key] : (translations.uk[key] != null ? translations.uk[key] : key);
  if (vars) {
    for (const k in vars) {
      str = str.replace(new RegExp(`\\{${k}\\}`, 'g'), vars[k]);
    }
  }
  return str;
}
