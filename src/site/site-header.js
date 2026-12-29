import { translate, getLanguage, languageSwitchEnabled, setLanguage } from '../i18n/index.js';

// RU: Создаёт общую шапку и навигационную цепочку.
// EN: Creates the shared header and breadcrumb.
export function mountSiteHeader(container, scene) {
  container.innerHTML = `<header class="lobby-header">
  <div class="lobby-header-main">
    <div class="lobby-brand"><strong>Протоколи безпеки</strong><span>Навчальна платформа з безпеки праці</span></div>
    <nav class="lobby-header-actions" aria-label="Основна навігація">
      <button type="button" data-action="directory">Усі матеріали</button>
      <span class="language-preview" aria-label="Мова інтерфейсу"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c-3 3-3 15 0 18M12 3c3 3 3 15 0 18"/></svg><button type="button" data-language="uk">UK</button><span aria-hidden="true">/</span><button type="button" data-language="en">EN</button></span>
    </nav>
  </div>
  <nav class="lobby-breadcrumb" aria-label="Навігаційний шлях"><span>Віртуальний кампус</span><span aria-hidden="true">/</span><span aria-current="page">Головний хол</span></nav>
</header>`;
  const breadcrumb = container.querySelector('.lobby-breadcrumb');
  let currentTitle;
  function update(name = currentTitle) {
    currentTitle = name;
    breadcrumb.replaceChildren();
    const home = document.createElement('a');
    home.href = 'index.html';
    home.textContent = translate('Віртуальний кампус');
    breadcrumb.append(home);
    const separator = () => {
      const node = document.createElement('span');
      node.textContent = '/';
      node.setAttribute('aria-hidden', 'true');
      breadcrumb.append(node);
    };
    separator();
    if (scene === 'lobby') {
      const node = document.createElement('span');
      node.textContent = translate('Головний хол');
      node.setAttribute('aria-current', 'page');
      breadcrumb.append(node);
      return;
    }
    const corridor = document.createElement(name ? 'button' : 'span');
    corridor.textContent = translate('Протоколи');
    if (name) {
      corridor.type = 'button';
      corridor.addEventListener('click', () => document.getElementById('classBack')?.click());
    } else {
      corridor.setAttribute('aria-current', 'page');
    }
    breadcrumb.append(corridor);
    if (name) {
      separator();
      const current = document.createElement('span');
      current.textContent = name;
      current.setAttribute('aria-current', 'page');
      breadcrumb.append(current);
    }
  }
  const renderLanguage = () => {
    container.querySelector('.lobby-brand strong').textContent = translate('Протоколи безпеки');
    container.querySelector('.lobby-brand span').textContent = translate('Навчальна платформа з безпеки праці');
    container.querySelector('[data-action="directory"]').textContent = translate('Усі матеріали');
    container.querySelector('.lobby-header-actions').setAttribute('aria-label', translate('site.navLabel'));
    container.querySelector('.lobby-breadcrumb').setAttribute('aria-label', translate('site.breadcrumbLabel'));
    if (!languageSwitchEnabled) container.querySelector('.language-preview').style.display = 'none';
    container.querySelector('.language-preview').setAttribute('aria-label', translate('site.languageLabel'));
    container.querySelectorAll('[data-language]').forEach(button => {
      button.setAttribute('aria-pressed', String(button.dataset.language === getLanguage()));
      button.title = button.dataset.language === 'uk' ? 'UK' : 'EN';
    });
    update();
  };
  container.querySelectorAll('[data-language]').forEach(button => {
    button.addEventListener('click', () => setLanguage(button.dataset.language));
  });
  window.addEventListener('academy:language', renderLanguage);
  renderLanguage();
  window.addEventListener('academy:scene', event => update(event.detail.title));
}
