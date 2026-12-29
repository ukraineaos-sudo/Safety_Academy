import uk from './locales/uk.js';
import en from './locales/en.js';
const dictionaries = {uk,en};
const ukKeyByValue = new Map(Object.entries(uk).map(([key,value]) => [value,key]));
export const languageSwitchEnabled = false;
let language = 'uk';
if (languageSwitchEnabled) try { const saved = localStorage.getItem('academy-language'); if (saved === 'uk' || saved === 'en') language = saved; } catch {}
document.documentElement.lang = language;
// RU: Возвращает перевод с резервом на украинский. EN: Returns a translation with Ukrainian fallback.
export function translate(key) { return dictionaries[language][key] ?? uk[key] ?? key; }
// RU: Возвращает оба перевода строки, сохранённой в украинских данных.
// EN: Returns both translations for a string stored in Ukrainian data.
export function getTranslationPairFromUkrainian(value) {
  const key = Object.hasOwn(uk,value) ? value : ukKeyByValue.get(value);
  if (!key) return {uk:value,en:value};
  return {uk:uk[key] ?? value,en:en[key] ?? uk[key] ?? value};
}
// RU: Переводит украинское название по выбранному языку интерфейса.
// EN: Translates a Ukrainian title into the selected interface language.
export function translateFromUkrainian(value) { return getTranslationPairFromUkrainian(value)[language]; }
// RU: Возвращает текущий язык. EN: Returns the current language.
export function getLanguage() { return language; }
// RU: Обновляет заголовок вкладки и поисковые метаданные из словаря.
// EN: Updates the tab title and search metadata from the dictionary.
export function setPageTitle(label) {
  const brand = translate('Протоколи безпеки');
  const title = label ? brand + ' · ' + label : brand;
  document.title = title;
  const description = translate('site.Description');
  for (const [selector, value] of [
    ['meta[name="description"]', description],
    ['meta[property="og:site_name"]', brand],
    ['meta[property="og:title"]', title],
    ['meta[property="og:description"]', description],
    ['meta[name="twitter:title"]', title],
    ['meta[name="twitter:description"]', description]
  ]) document.querySelector(selector)?.setAttribute('content', value);
}

// RU: Сохраняет язык и уведомляет компоненты. EN: Saves the language and notifies components.
export function setLanguage(value) { if (!languageSwitchEnabled || !dictionaries[value] || value === language) return; language=value; document.documentElement.lang=value; try { localStorage.setItem('academy-language',value); } catch {} setPageTitle(translate(document.documentElement.dataset.platformPage)); window.dispatchEvent(new Event('academy:language')); }

if (document.documentElement.dataset.platformPage) setPageTitle(translate(document.documentElement.dataset.platformPage));
