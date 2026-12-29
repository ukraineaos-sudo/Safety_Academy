import { getLanguage, getTranslationPairFromUkrainian, translate, translateFromUkrainian } from '../i18n/index.js';
import { createLanguageToggle } from '../i18n/language-toggle.js';
import { findProtocol, isProtocolAvailable } from '../data/protocol-registry.js';

// RU: Создаёт поиск и каталог материалов холла с одной записью на материал.
// EN: Creates lobby search and catalogue views with one record per material.
export function createLobbyMaterialCatalog({wings,availability,show,button,notify,openCourse,modal,modalTitle,closeButton}) {
  const materials = wings.flatMap(wing => wing.courses.map(sourceTitle => ({
    wing,
    sourceTitle,
    title: findProtocol(sourceTitle)?.title ?? getTranslationPairFromUkrainian(sourceTitle),
    category: getTranslationPairFromUkrainian(wing.title)
  })));
  let activeView = null;

  // RU: Доступность материала зависит от конкретного протокола, а не только от крыла.
  // EN: Material availability depends on the protocol, not just its wing.
  const isReady = material => Boolean(availability[material.wing.id] && (material.wing.id !== 'protocols' || isProtocolAvailable(findProtocol(material.sourceTitle))));

  // RU: Применяет доступные переводы к кнопке закрытия каталога.
  // EN: Applies the current translation to the catalogue close button.
  function renderCloseLabel() {
    closeButton.setAttribute('aria-label',translate('lobby.modal.close'));
    closeButton.title = translate('lobby.modal.close');
  }

  function createLanguageSwitcher() {
    return createLanguageToggle().element;
  }

  // RU: Обновляет счётчик и список поиска, не заменяя поле с запросом.
  // EN: Updates the search count and results without replacing the query field.
  function renderSearchResults(view) {
    const query = view.input.value.trim().toLocaleLowerCase().normalize('NFC');
    const terms = query.split(/\s+/).filter(Boolean);
    const filtered = materials.filter(material => {
      const text = [material.title.uk,material.title.en,material.category.uk,material.category.en]
        .join(' ').toLocaleLowerCase().normalize('NFC');
      return isReady(material) && terms.every(term => text.includes(term));
    });

    view.count.textContent = translate('lobby.search.count').replace('{count}',String(filtered.length));
    view.instructions.textContent = terms.length ? translate('lobby.search.instructions') : translate('lobby.search.showAll');
    view.list.replaceChildren();
    if (!filtered.length) {
      view.list.append(document.createElement('p'));
      const message = view.list.firstElementChild;
      message.className = 'note';
      message.textContent = translate('lobby.search.noResults');
      const hint = document.createElement('p');
      hint.className = 'note';
      hint.textContent = translate('lobby.search.noResultsHint');
      view.list.append(hint);
      return;
    }

    for (const material of filtered) {
      const name = material.title[getLanguage()];
      const ready = isReady(material);
      const item = button(name,() => openCourse(material.wing,material.sourceTitle));
      item.dataset.materialKey = material.sourceTitle;
      item.setAttribute('aria-label',ready ? name : `${name}: ${translate('Матеріал готується')}`);
      if (!ready) item.setAttribute('aria-disabled','true');
      const details = document.createElement('small');
      details.textContent = ready ? material.category[getLanguage()] : `${material.category[getLanguage()]} · ${translate('Матеріал готується')}`;
      item.append(details);
      view.list.append(item);
    }
  }

  // RU: Обновляет открытый каталог, сохраняя прокрутку при смене языка.
  // EN: Refreshes the open catalogue and preserves its scroll position on language change.
  function renderDirectory(view) {
    const scrollTop = view.preserveScroll ? modal.scrollTop : 0;
    modalTitle.textContent = translate('lobby.catalog.title');
    renderCloseLabel();
    view.root.replaceChildren();
    view.root.append(createLanguageSwitcher());
    const total = document.createElement('p');
    total.className = 'note';
    total.textContent = translate('lobby.catalog.total').replace('{count}',String(materials.filter(isReady).length));
    view.root.append(total);

    for (const wing of wings) {
      const group = document.createElement('section');
      group.className = 'catalog-group';
      const heading = document.createElement('h3');
      heading.textContent = translateFromUkrainian(wing.title);
      const wingMaterials = materials.filter(item => item.wing.id === wing.id && isReady(item));
      if (!wingMaterials.length) continue;
      const readyCount = wingMaterials.filter(isReady).length;
      const count = document.createElement('p');
      count.className = 'note';
      count.textContent = (readyCount ? translate('lobby.catalog.available') : translate('lobby.catalog.preparing'))
        .replace('{count}',String(readyCount || wing.courses.length));
      const list = document.createElement('div');
      for (const material of wingMaterials) {
        const ready = isReady(material);
        const name = material.title[getLanguage()];
        const item = button(name,() => openCourse(wing,material.sourceTitle));
        item.dataset.materialKey = material.sourceTitle;
        item.setAttribute('aria-label',ready ? name : `${name}: ${translate('Матеріал готується')}`);
        if (!ready) item.setAttribute('aria-disabled','true');
        const details = document.createElement('small');
        details.textContent = ready ? translateFromUkrainian(wing.title) : `${translateFromUkrainian(wing.title)} · ${translate('Матеріал готується')}`;
        item.append(details);
        list.append(item);
      }
      group.append(heading,count,list);
      view.root.append(group);
    }
    view.preserveScroll = true;
    modal.scrollTop = scrollTop;
  }

  // RU: Открывает поиск и сохраняет запрос при изменении языка.
  // EN: Opens search and retains the query when the language changes.
  function openSearch(query = '') {
    const root = show(translate('lobby.search.title'));
    const input = document.createElement('input');
    input.type = 'search';
    input.className = 'modal-search';
    input.value = query;
    input.placeholder = translate('lobby.search.placeholder');
    input.setAttribute('aria-label',translate('lobby.search.label'));
    input.title = translate('lobby.search.label');
    const instructions = document.createElement('p');
    instructions.className = 'note';
    const count = document.createElement('p');
    count.className = 'note';
    count.setAttribute('role','status');
    const list = document.createElement('div');
    const languageSwitcher = createLanguageSwitcher();
    root.append(languageSwitcher,input,instructions,count,list);
    const view = {type:'search',input,instructions,count,list,languageSwitcher};
    activeView = view;
    input.addEventListener('input',() => renderSearchResults(view));
    renderCloseLabel();
    renderSearchResults(view);
    input.focus();
    return view;
  }

  // RU: Открывает общий каталог с уникальными записями и состоянием доступа.
  // EN: Opens the general catalogue with unique records and access states.
  function openDirectory() {
    const root = show(translate('lobby.catalog.title'));
    const view = {type:'directory',root,preserveScroll:false};
    activeView = view;
    renderDirectory(view);
    return view;
  }

  // RU: Обновляет только активное окно поиска или каталога после смены языка.
  // EN: Refreshes only the active search or catalogue view after a language change.
  function refresh() {
    if (!activeView) return;
    if (activeView.type === 'search') {
      modalTitle.textContent = translate('lobby.search.title');
      activeView.input.placeholder = translate('lobby.search.placeholder');
      activeView.input.setAttribute('aria-label',translate('lobby.search.label'));
      activeView.input.title = translate('lobby.search.label');
      const nextToggle = createLanguageSwitcher();
      activeView.languageSwitcher.replaceWith(nextToggle);
      activeView.languageSwitcher = nextToggle;
      renderCloseLabel();
      renderSearchResults(activeView);
    } else renderDirectory(activeView);
  }

  window.addEventListener('academy:language',refresh);
  // RU: Сбрасывает активное представление перед открытием другого окна.
  // EN: Clears the active view before another dialog is opened.
  function deactivate() {
    activeView = null;
  }

  return {
    openSearch,
    openDirectory,
    deactivate,
    refresh
  };
}
