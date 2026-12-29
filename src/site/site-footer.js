import { translate } from '../i18n/index.js';

// RU: Создаёт общий информационный подвал.
// EN: Creates the shared informational footer.
export function mountSiteFooter(container) {
  container.innerHTML = `<footer class="lobby-footer">
  <div class="lobby-footer-columns">
    <section class="lobby-footer-about"><h2>Протоколи безпеки</h2><p>Навчальна платформа з охорони праці та виробничої безпеки.</p></section>
    <nav class="lobby-footer-section" data-footer-nav="materials" aria-label="Навчальні матеріали"><h2>Навчальні матеріали</h2><button type="button" data-wing="protocols">Протоколи</button><button type="button" data-wing="special">Тренінгові матеріали</button><button type="button" data-wing="other">Тести для перевірки знань</button><button type="button" data-action="library">Бібліотека</button></nav>
    <nav class="lobby-footer-section" data-footer-nav="info" aria-label="Інформація"><h2>Інформація</h2><button type="button" data-action="info" data-info="about">Про платформу</button><button type="button" data-action="info" data-info="legal">Юридична інформація</button><button type="button" data-action="info" data-info="contacts">Контакти</button><button type="button" data-action="info" data-info="impressum">Impressum</button><button type="button" data-action="info" data-info="privacy">Політика конфіденційності</button><button type="button" data-action="info" data-info="terms">Умови використання</button></nav>
  </div>
  <div class="lobby-footer-bottom"><span>© 2026 Протоколи безпеки.</span><button type="button" data-action="cookies"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M20.5 13.2a8.5 8.5 0 1 1-9.7-9.7 3.8 3.8 0 0 0 4.6 4.6 3.8 3.8 0 0 0 5.1 5.1Z"/><circle cx="8.5" cy="11" r=".8"/><circle cx="11" cy="16" r=".8"/><circle cx="16" cy="15" r=".8"/></svg>Налаштування cookies</button></div>
</footer>`;
  const nodes = [...container.querySelectorAll('h2,p,button')];
  const labels = nodes.map(node => [...node.childNodes].find(child => child.nodeType === Node.TEXT_NODE && child.textContent.trim()));
  const keys = labels.map(node => node?.textContent.trim());
  const render = () => {
    labels.forEach((node, index) => {
      if (node && keys[index]) node.textContent = translate(keys[index]);
    });
    container.querySelector('.lobby-footer-bottom > span').textContent = '© 2026 ' + translate('Протоколи безпеки') + '.';
    container.querySelector('[data-footer-nav="materials"]').setAttribute('aria-label', translate('site.materialsLabel'));
    container.querySelector('[data-footer-nav="info"]').setAttribute('aria-label', translate('site.infoLabel'));
    const cookies = container.querySelector('[data-action="cookies"]');
    cookies.setAttribute('aria-label', translate('Налаштування cookies'));
    cookies.title = translate('Налаштування cookies');
  };
  window.addEventListener('academy:language', render);
  render();
}
