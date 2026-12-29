import { translate, translateFromUkrainian } from '../i18n/index.js';
import { createLanguageToggle } from '../i18n/language-toggle.js';
import { CookieManager } from '../cookies/cookie-manager.js';
import { protocolIdFromSourceTitle } from '../data/protocol-id.js';
import { findProtocol, isProtocolAvailable } from '../data/protocol-registry.js';
import { getLanguage } from '../i18n/index.js';

// RU: Локализованные модальные окна холла с обновлением при смене языка.
// EN: Localized lobby dialogs that refresh when the language changes.
export function createLobbyModals({ show, button, el, wings, availability, route, notify, modal, modalTitle, closeButton }) {
  let active = null;

  const contacts = [
    [
      "office@esosh.net",
      "mailto:office@esosh.net"
    ],
    [
      "+38 (050) 441-99-36",
      "tel:+380504419936"
    ],
    [
      "+38 (097) 172-20-78",
      "tel:+380971722078"
    ],
    [
      "www.esosh.net",
      "https://www.esosh.net/"
    ],
    [
      "Facebook",
      "https://www.facebook.com/groups/esosh"
    ],
    [
      "Instagram",
      "https://www.instagram.com/esosh_ukraine/"
    ],
    [
      "LinkedIn",
      "https://www.linkedin.com/company/esosh-the-european-society-of-occupational-safety-health/"
    ],
    [
      "YouTube",
      "https://www.youtube.com/@esosh7814"
    ],
    [
      "Telegram",
      "https://web.telegram.org/k/#@esosh_info"
    ]
  ];
  const INFO_SECTIONS = [
    ['about', 'Про платформу', 'lobby.info.aboutBody'],
    ['legal', 'Юридична інформація', 'lobby.info.legalBody'],
    ['contacts', 'Контакти', 'lobby.info.contactsBody'],
    ['impressum', 'Impressum', 'lobby.info.impressumBody'],
    ['privacy', 'Політика конфіденційності', 'lobby.info.privacyBody'],
    ['terms', 'Умови використання', 'lobby.info.termsBody']
  ];

  function labelClose() {
    const text = translate('lobby.modal.close');
    closeButton.setAttribute('aria-label', text);
    closeButton.title = text;
  }

  function headingFor(view) {
    if (view.type === 'info') return translate('lobby.info.title');
    if (view.type === 'library') return translate('Бібліотека');
    if (view.type === 'wing') {
      const wing = wings.find(item => item.id === view.wingId);
      return wing ? translate(wing.title) : '';
    }
    if (view.type === 'course') return findProtocol(view.sourceTitle)?.title[getLanguage()] ?? translateFromUkrainian(view.sourceTitle);
    return '';
  }

  function openInfo(section = null) {
    active = { type: 'info', section: section || null };
    render();
  }

  function openLibrary() {
    active = { type: 'library' };
    render();
  }

  function openWing(id) {
    const wing = wings.find(item => item.id === id);
    if (!wing) return;
    if (!availability[id]) {
      notify(translate('Матеріал готується'), 'Матеріал готується');
      return;
    }
    if (!route({ scene: 'corridor', wingId: id })) return;
    active = { type: 'wing', wingId: id };
    render();
  }

  function openCourseView(wing, sourceTitle) {
    if (!availability[wing.id]) {
      notify(translate('Матеріал готується'), 'Матеріал готується');
      return;
    }
    const protocolId = wing.id === 'protocols' ? protocolIdFromSourceTitle(sourceTitle) : null;
    if (wing.id === 'protocols' && !isProtocolAvailable(findProtocol(protocolId))) {
      notify(translate('Матеріал готується'), 'Матеріал готується');
      return;
    }
    if (!route({
      scene: 'classroom',
      wingId: wing.id,
      protocolId,
      courseTitle: sourceTitle
    })) return;
    active = { type: 'course', wingId: wing.id, sourceTitle };
    render();
  }

  function fill(root) {
    if (active.type === 'info') {
      for (const [id, titleKey, bodyKey] of INFO_SECTIONS) {
        if (active.section && active.section !== id) continue;
        root.append(el('h3', translate(titleKey)));
        for (const paragraph of translate(bodyKey).split('\n\n')) {
          const node = el('p', paragraph);
          if (id === 'privacy' && paragraph.includes('https://vercel.com/legal/privacy-notice')) {
            node.textContent = paragraph.split('https://vercel.com/legal/privacy-notice')[0];
            const link = el('a', 'https://vercel.com/legal/privacy-notice');
            link.href = 'https://vercel.com/legal/privacy-notice';
            link.target = '_blank';
            link.rel = 'noopener noreferrer';
            node.append(link);
          }
          root.append(node);
        }
        if (id === 'contacts') {
          root.append(el('h4', translate('lobby.info.organization'), 'contact-organization'));
          const details = el('div', null, 'contact-details');
          const socials = el('div', null, 'contact-socials');
          const icons = [
            '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
            '<path d="M7 3h3l2 5-3 2a15 15 0 0 0 5 5l2-3 5 2v3c0 2-2 4-4 4C10 20 4 14 3 7c0-2 2-4 4-4Z"/>',
            '<path d="M7 3h3l2 5-3 2a15 15 0 0 0 5 5l2-3 5 2v3c0 2-2 4-4 4C10 20 4 14 3 7c0-2 2-4 4-4Z"/>',
            '<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/>',
            '<path d="M14 21v-8h3l1-4h-4V7c0-1 1-2 3-2h1V2h-3c-4 0-6 2-6 6v1H6v4h3v8"/>',
            '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17.5 6.5h.1"/>',
            '<path d="M5 9v11M5 5h.1M10 20V9h4v2c3-4 6-2 6 2v7"/>',
            '<rect x="2" y="5" width="20" height="14" rx="4"/><path d="m10 9 5 3-5 3z"/>',
            '<path d="m2 11 20-8-4 18-6-6-4 3 1-6 9-6-11 7z"/>'
          ];
          contacts.forEach(([label, href], index) => {
            const link = el('a', null, 'contact-link');
            link.href = href;
            if (href.startsWith('https:')) {
              link.target = '_blank';
              link.rel = 'noopener noreferrer';
            }
            const icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
            icon.setAttribute('viewBox', '0 0 24 24');
            icon.setAttribute('fill', 'none');
            icon.setAttribute('stroke', 'currentColor');
            icon.setAttribute('stroke-width', '1.7');
            icon.setAttribute('stroke-linecap', 'round');
            icon.setAttribute('stroke-linejoin', 'round');
            icon.setAttribute('aria-hidden', 'true');
            icon.innerHTML = icons[index];
            link.append(icon, el('span', label));
            (index < 4 ? details : socials).append(link);
          });
          root.append(details, socials);
        }
      }
      if (!active.section) root.append(button(translate('Налаштування cookies'), () => CookieManager.open()));
      return;
    }
    if (active.type === 'library') {
      root.append(el('p', translate('lobby.library.body')));
      root.append(el('p', translate('lobby.library.empty'), 'library-delivery'));
      return;
    }
    if (active.type === 'wing') {
      const wing = wings.find(item => item.id === active.wingId);
      if (!wing) return;
      root.append(el('p', translate('lobby.wing.pick')));
      root.append(el('p', translate('lobby.wing.demoNote').replace('{count}', String(wing.courses.length)), 'note'));
      for (const name of wing.courses) {
        root.append(button(`${findProtocol(name)?.title[getLanguage()] ?? translateFromUkrainian(name)}  →`, () => openCourseView(wing, name)));
      }
      return;
    }
    if (active.type === 'course') {
      const wing = wings.find(item => item.id === active.wingId);
      if (!wing) return;
      root.append(el('p', translate('lobby.course.section').replace('{wing}', translate(wing.title))));
      root.append(el('p', translate('lobby.course.stub'), 'note'));
      root.append(button(
        translate('lobby.course.back').replace('{wing}', translate(wing.title)),
        () => openWing(wing.id)
      ));
    }
  }

  function render() {
    if (!active) return;
    const root = show(headingFor(active));
    labelClose();
    root.append(createLanguageToggle().element);
    fill(root);
  }

  function deactivate() {
    active = null;
  }

  window.addEventListener('academy:language', () => {
    if (!active || !modal.open) return;
    render();
  });

  return {
    openInfo,
    openLibrary,
    openWing,
    openCourseView,
    deactivate,
    render
  };
}
