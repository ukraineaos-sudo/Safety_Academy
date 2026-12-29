import { translate } from '../i18n/index.js';
import { mountSiteHeader } from '../site/site-header.js';
import { mountSiteFooter } from '../site/site-footer.js';
import { CookieManager } from '../cookies/cookie-manager.js';
import { mountLobbyLocalization } from './lobby-localization.js';
import { createLobbyMaterialCatalog } from './lobby-material-catalog.js';
import { createLobbyModals } from './lobby-modals.js';
import { clearOpenProtocol } from '../data/protocol-id.js';
import { protocols } from '../data/protocol-registry.js';
import './lobby-navigation.js';

'use strict';

// RU: Хол не должен повторно открывать отложенный протокол при обычном входе в крыло.
// EN: The lobby must not revive a pending protocol during a normal wing entry.
clearOpenProtocol();

mountSiteHeader(document.getElementById('siteHeader'), 'lobby');
mountSiteFooter(document.getElementById('siteFooter'));

const stage = document.querySelector('.stage');
const board = stage.querySelector('.info');
function placeBoard() {
  const k = stage.clientWidth / 1408;
  const v = stage.clientHeight / 1056;
  board.style.transform = `matrix3d(${1.219806338028169 * k},${0.896830985915493 * v},0,0.0016872065727699531,${0.0 * k},${0.9068181818181819 * v},0,0.0,0,0,1,0,${36.0 * k},${195.0 * v},0,1)`;
}
new ResizeObserver(placeBoard).observe(stage);
placeBoard();

// RU: Хол остаётся интерактивным на сенсоре; mobile-nav — дополнение, не замена.
// EN: The lobby stays interactive on touch; mobile-nav is an alternative, not a replacement.

const wings = [
  {
    id: 'protocols',
    title: 'Протоколи',
    courses: [
      ...protocols.map(protocol => protocol.title.uk),
      ...Array.from({ length: Math.max(0, 6 - protocols.length) }, () => 'Матеріал готується')
    ]
  },
  {
    id: 'special',
    title: 'Тренінгові матеріали',
    courses: ['Лідерство у сфері безпеки', 'Практикум з розслідування інцидентів', 'Управління підрядниками']
  },
  {
    id: 'other',
    title: 'Тести для перевірки знань',
    courses: ['Тест: основи охорони праці', 'Тест: повторення матеріалу', 'Тест: виробнича безпека']
  }
];

// Independent availability flags. No change to the background image or arch geometry.
const wingAvailability = { protocols: true, special: false, other: false };
mountLobbyLocalization(wings, wingAvailability);

let materialCatalog = null;
let lobbyModals = null;

const modal = document.querySelector('#modal');
const content = document.querySelector('#modal-content');
const title = document.querySelector('#modal-title');
const welcome = document.querySelector('#welcome');
const closeButton = document.querySelector('#close');

const el = (tag, text, cls) => {
  const node = document.createElement(tag);
  if (text != null) node.textContent = text;
  if (cls) node.className = cls;
  return node;
};
function button(text, fn, cls = 'item') {
  const node = el('button', text, cls);
  node.type = 'button';
  node.addEventListener('click', fn);
  return node;
}

let modalOpener = null;
function show(heading, options = {}) {
  if (!options.preserveActive) {
    materialCatalog?.deactivate();
    lobbyModals?.deactivate();
  }
  title.textContent = heading;
  content.replaceChildren();
  if (!modal.open) {
    modalOpener = document.activeElement;
    modal.showModal();
  }
  return content;
}

function notify(text, key) {
  const toast = document.querySelector('#toast');
  toast.dataset.translationKey = key || '';
  toast.textContent = key ? translate(key) : text;
  toast.hidden = false;
  clearTimeout(notify.timer);
  notify.timer = setTimeout(() => { toast.hidden = true; }, 2800);
}

function route(detail) {
  return window.dispatchEvent(new CustomEvent('academy:navigate', { detail, cancelable: true }));
}

CookieManager.configure({ modal, welcome, show, notify });

lobbyModals = createLobbyModals({
  show: (heading) => {
    materialCatalog?.deactivate();
    return show(heading, { preserveActive: true });
  },
  button,
  el,
  wings,
  availability: wingAvailability,
  route,
  notify,
  modal,
  modalTitle: title,
  closeButton
});

materialCatalog = createLobbyMaterialCatalog({
  wings,
  availability: wingAvailability,
  show: (heading) => {
    lobbyModals?.deactivate();
    return show(heading, { preserveActive: true });
  },
  button,
  notify,
  openCourse: (wing, name) => lobbyModals.openCourseView(wing, name),
  modal,
  modalTitle: title,
  closeButton
});

function action(name, section = null) {
  if (name === 'cookies') return CookieManager.open();
  if (name === 'dismiss') return CookieManager.dismiss();
  if (name === 'directory') return materialCatalog.openDirectory();
  if (name === 'info') return lobbyModals.openInfo(section);
  if (name === 'library') return lobbyModals.openLibrary();
}

// RU: На touch нет hover — кратко подсвечиваем «Матеріал готується» на закрытых крыльях.
// EN: Touch has no hover — briefly reveal “Content Coming Soon” on closed wings.
function revealUnavailableWing(wingId) {
  const wing = stage.querySelector(`.wing[data-wing="${wingId}"]`);
  if (!wing || !wing.classList.contains('unavailable')) return;
  wing.classList.add('is-pressed');
  clearTimeout(revealUnavailableWing.timer);
  revealUnavailableWing.timer = setTimeout(() => wing.classList.remove('is-pressed'), 1200);
}
stage.addEventListener('pointerdown', event => {
  const target = event.target.closest('button[data-wing]');
  if (!target || wingAvailability[target.dataset.wing]) return;
  revealUnavailableWing(target.dataset.wing);
});

document.addEventListener('click', event => {
  const target = event.target.closest('button');
  if (!target) return;
  if (target.dataset.wing) {
    if (!wingAvailability[target.dataset.wing]) {
      revealUnavailableWing(target.dataset.wing);
      notify(translate('Матеріал готується'), 'Матеріал готується');
      return;
    }
    lobbyModals.openWing(target.dataset.wing);
    return;
  }
  if (target.dataset.action) {
    action(target.dataset.action, target.dataset.info || null);
    return;
  }
  if (target.dataset.consent) CookieManager.accept(target.dataset.consent);
});

document.querySelectorAll('form[role=search]').forEach(form => {
  form.addEventListener('submit', event => {
    event.preventDefault();
    materialCatalog.openSearch(form.querySelector('input').value);
  });
});

closeButton.addEventListener('click', () => modal.close());
modal.addEventListener('close', () => {
  materialCatalog.deactivate();
  lobbyModals.deactivate();
  if (modalOpener && typeof modalOpener.focus === 'function') modalOpener.focus();
  modalOpener = null;
});
modal.addEventListener('click', event => {
  if (event.target !== modal) return;
  const rect = modal.getBoundingClientRect();
  if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) modal.close();
});

const pendingAction = sessionStorage.getItem('academy:lobby-action');
if (pendingAction) {
  sessionStorage.removeItem('academy:lobby-action');
  const [kind, value, section] = pendingAction.split(':');
  if (kind === 'wing' && !wingAvailability[value]) notify(translate('Матеріал готується'), 'Матеріал готується');
  else if (kind === 'wing') lobbyModals.openWing(value);
  else if (kind === 'action') action(value, section || null);
}

// RU: Открывает политику по ссылке из настроек. EN: Opens the privacy policy from preferences.
function openPrivacyFromHash() {
  if (location.hash === '#privacy') lobbyModals.openInfo('privacy');
}
window.addEventListener('hashchange', openPrivacyFromHash);
openPrivacyFromHash();
