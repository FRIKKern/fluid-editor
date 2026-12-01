// Page Settings' search rows (ours): Hide from Search Engines asks search engines to skip the page with a robots
// noindex tag, and Language sets <html lang> (with dir="rtl" for Arabic and Hebrew) on page.html and Export HTML, so
// screen readers speak the page in its language. A page already marked noindex (page-missing.js) gets no second tag.
export const LANGUAGES = [
  ['en', 'English'], ['es', 'Spanish'], ['fr', 'French'], ['de', 'German'], ['pt', 'Portuguese'], ['it', 'Italian'],
  ['nl', 'Dutch'], ['sv', 'Swedish'], ['no', 'Norwegian'], ['da', 'Danish'], ['fi', 'Finnish'], ['pl', 'Polish'],
  ['ja', 'Japanese'], ['zh', 'Chinese'], ['ko', 'Korean'], ['ar', 'Arabic'], ['he', 'Hebrew'], ['hi', 'Hindi'],
];
const RTL = new Set(['ar', 'he']);
// The page's language code: a listed one, else English.
export const pageLang = (model) => (LANGUAGES.some(([code]) => code === model?.lang) ? model.lang : 'en');
export const pageDir = (model) => (RTL.has(pageLang(model)) ? 'rtl' : 'ltr');
// The <html> tag's attributes: lang="en", or lang="ar" dir="rtl".
export const htmlLangAttrs = (model) => `lang="${pageLang(model)}"${pageDir(model) === 'rtl' ? ' dir="rtl"' : ''}`;
export const seoHeadHtml = (model) => (model?.hideFromSearch && !model.noindex ? '\n<meta name="robots" content="noindex">' : '');
