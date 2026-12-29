import { getLanguage, languageSwitchEnabled, setLanguage, translate } from './index.js';

// RU: Компактный переключатель UK/EN для модальных окон.
// EN: Compact UK/EN switcher for modal dialogs.
export function createLanguageToggle() {
  const switcher = document.createElement('div');
  if (!languageSwitchEnabled) switcher.style.display = 'none';
  switcher.className = 'modal-language-toggle';
  switcher.setAttribute('role', 'group');

  function render() {
    switcher.setAttribute('aria-label', translate('lobby.modal.language'));
    switcher.replaceChildren();
    for (const [index, locale] of ['uk', 'en'].entries()) {
      if (index) {
        const separator = document.createElement('span');
        separator.setAttribute('aria-hidden', 'true');
        separator.textContent = '/';
        switcher.append(separator);
      }
      const control = document.createElement('button');
      control.type = 'button';
      control.textContent = locale.toUpperCase();
      control.dataset.modalLanguage = locale;
      control.setAttribute('aria-pressed', String(locale === getLanguage()));
      control.addEventListener('click', () => setLanguage(locale));
      switcher.append(control);
    }
  }

  render();
  return { element: switcher, render };
}
