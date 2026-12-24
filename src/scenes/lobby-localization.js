import { translate, setPageTitle } from '../i18n/index.js';

// RU: Подключает перевод подписей и доступных текстовых атрибутов холла.
// EN: Connects translations for the lobby labels and accessible text attributes.
export function mountLobbyLocalization(wings, availability) {
  const stage = document.querySelector('.stage');
  const mobileNav = document.querySelector('.mobile-nav');

  // RU: Сохраняет заданные переносы строк без вставки HTML из словаря.
  // EN: Applies the configured line breaks without inserting dictionary HTML.
  function setMultiline(node, text) {
    node.replaceChildren();
    text.split('\n').forEach((line, index) => {
      if (index) node.append(document.createElement('br'));
      node.append(document.createTextNode(line));
    });
  }

  // RU: Обновляет подписи холла и названия недоступных направлений.
  // EN: Refreshes lobby labels and the names of unavailable learning areas.
  function render() {
    setPageTitle(translate('site.pageLobby'));
    stage.setAttribute('aria-label', translate('lobby.sceneLabel'));
    stage.querySelector(':scope > img').alt = translate('lobby.imageAlt');

    const info = stage.querySelector('.info');
    const infoTitle = translate('lobby.infoTitle');
    const infoLabels = ['lobby.infoAbout', 'lobby.infoLegal', 'lobby.infoContacts'];
    info.querySelector('strong').textContent = infoTitle;
    info.querySelectorAll('small').forEach((node, index) => setMultiline(node, translate(infoLabels[index])));
    info.setAttribute('aria-label', [infoTitle, ...infoLabels.map(key => translate(key))].join('. ').replaceAll('\n', ' '));
    info.title = infoTitle;

    const platform = translate('Протоколи безпеки');
    stage.querySelector('.desk-title').textContent = platform;
    stage.querySelector('.desk-title').title = platform;
    mobileNav.setAttribute('aria-label', translate('lobby.mobileLabel'));
    mobileNav.querySelector('h1').textContent = platform;
    mobileNav.querySelector('p').textContent = translate('lobby.mobileIntro');

    const searchLabel = translate('lobby.searchLabel');
    for (const input of document.querySelectorAll('.reception input[type="search"], .mobile-nav input[type="search"]')) {
      input.placeholder = translate('lobby.searchPlaceholder');
      input.setAttribute('aria-label', searchLabel);
      input.title = searchLabel;
      input.closest('form').setAttribute('aria-label', searchLabel);
      const button = input.closest('form').querySelector('button');
      button.setAttribute('aria-label', translate('lobby.searchAction'));
      button.title = translate('lobby.searchAction');
    }

    const signKeys = {special: 'lobby.signTraining', other: 'lobby.signTests'};
    for (const button of stage.querySelectorAll('button[data-wing]')) {
      const wing = wings.find(item => item.id === button.dataset.wing);
      if (!wing) continue;
      const ready = availability[wing.id];
      const name = translate(wing.title);
      const accessibleName = ready ? name : `${name}: ${translate('Матеріал готується')}`;
      button.classList.toggle('unavailable', !ready);
      button.setAttribute('aria-label', accessibleName);
      button.title = accessibleName;
      const label = button.querySelector('.wing-text');
      if (label) setMultiline(label, translate(signKeys[wing.id] ?? wing.title));
      const state = button.querySelector('.wing-state');
      if (state) state.textContent = translate('Матеріал готується');
    }

    for (const button of mobileNav.querySelectorAll('button[data-wing]')) {
      const wing = wings.find(item => item.id === button.dataset.wing);
      if (!wing) continue;
      const ready = availability[wing.id];
      const name = translate(wing.title);
      const accessibleName = ready ? name : `${name}: ${translate('Матеріал готується')}`;
      button.classList.toggle('unavailable', !ready);
      button.setAttribute('aria-label', accessibleName);
      button.title = accessibleName;
      button.querySelector('.mobile-wing-label').textContent = name;
      const state = button.querySelector('.mobile-wing-state');
      state.textContent = ready ? '→' : translate('Матеріал готується');
      state.classList.toggle('mobile-status', !ready);
    }

    for (const button of document.querySelectorAll('#siteFooter button[data-wing]')) {
      const wing = wings.find(item => item.id === button.dataset.wing);
      if (!wing) continue;
      const ready = availability[wing.id];
      const name = translate(wing.title);
      button.classList.toggle('unavailable', !ready);
      button.setAttribute('aria-label', ready ? name : `${name}: ${translate('Матеріал готується')}`);
      button.title = ready ? name : `${name}: ${translate('Матеріал готується')}`;
    }

    const libraryLabel = translate('Бібліотека');
    const library = stage.querySelector('.library');
    library.querySelector('.action-label').textContent = libraryLabel;
    library.setAttribute('aria-label', libraryLabel);
    library.title = libraryLabel;
    mobileNav.querySelector('[data-action="library"]').textContent = libraryLabel;
    mobileNav.querySelector('[data-action="library"]').title = libraryLabel;
    const mobileInfo = mobileNav.querySelector('[data-action="info"]');
    mobileInfo.textContent = infoTitle;
    mobileInfo.title = infoTitle;

    for (const button of document.querySelectorAll('.stage [data-action="cookies"], .mobile-nav [data-action="cookies"]')) {
      const label = translate('Налаштування cookies');
      button.setAttribute('aria-label', label);
      button.title = label;
    }

    const toast = document.querySelector('#toast');
    if (!toast.hidden && toast.dataset.translationKey) toast.textContent = translate(toast.dataset.translationKey);
  }

  window.addEventListener('academy:language', render);
  render();
  return render;
}
