import { translate } from '../i18n/index.js';

// RU: Отображает три компонента выбранного протокола на доске.
// EN: Displays the selected protocol's three components on the board.
export function createBoardContent($) {
  let protocol = null;
  const notice = $('boardNotice');

  function render(selected) {
    protocol = selected;
    $('boardZoomNumber').textContent = `${translate('classroom.protocol')} ${String(protocol?.order ?? 1).padStart(2, '0')}`;
    $('boardZoomTitle').textContent = translate('classroom.boardHeading');
    $('boardClose').setAttribute('aria-label', translate('classroom.boardClose'));
    for (const card of document.querySelectorAll('#boardZoom .board-card')) {
      const zone = card.dataset.zone;
      const ready = Boolean(protocol?.[zone]?.href);
      const label = zone === 'document'
        ? `${translate('classroom.readProtocol')} ${translate('classroom.protocol')} №${protocol?.order ?? 1}`
        : translate(`classroom.${zone}`);
      card.querySelector('.board-card-label').textContent = label;
      card.querySelector('.board-card-state').textContent = ready ? translate('classroom.open') : translate('Матеріал готується');
      card.classList.toggle('is-ready', ready);
      card.setAttribute('aria-disabled',String(!ready));
      card.setAttribute('aria-label', `${label} — ${ready ? translate('classroom.open') : translate('Матеріал готується')}`);
    }
    if (notice.dataset.showing === 'true') notice.textContent = translate('Матеріал готується');
  }

  for (const card of document.querySelectorAll('#boardZoom .board-card')) {
    card.addEventListener('click', () => {
      const component = protocol?.[card.dataset.zone];
      if (component?.href) { location.href = component.href; return; }
      notice.dataset.showing = 'true';
      notice.textContent = translate('Матеріал готується');
    });
  }

  return { render, clearNotice() { notice.dataset.showing = 'false'; notice.textContent = ''; } };
}
