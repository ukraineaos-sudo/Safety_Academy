import { getLanguage, translate } from '../i18n/index.js';
import { findProtocol } from '../data/protocol-registry.js';
import { createBoardContent } from './protocol-board-content.js';
import { createBoardMotion } from './protocol-board-motion.js';

// RU: Связывает выбранный протокол, содержимое доски и её движение.
// EN: Connects the selected protocol, board content, and board motion.
export function createClassroom($) {
  const view = $('classView');
  view.style.setProperty('--class-photo', `url("${$('classStage').querySelector('img').src}")`);
  const motion = createBoardMotion($);
  const content = createBoardContent($);
  let protocol = null;

  function renderText() {
    const language = getLanguage();
    view.setAttribute('aria-label', translate('classroom.label'));
    $('classStage').querySelector('img').alt = translate('classroom.imageAlt');
    $('classBack').textContent = translate('classroom.return');
    $('classNumber').textContent = `${translate('classroom.protocol')} ${String(protocol?.order ?? 1).padStart(2, '0')}`;
    $('classTitle').textContent = protocol?.title[language] ?? '';
    $('classTitle').title = protocol?.title[language] ?? '';
    $('classStage').querySelector('.board-sub').textContent = translate('Протоколи безпеки')+' · '+translate('site.LearningModule');
    $('classBoard').setAttribute('aria-label', translate('classroom.boardOpen'));
    content.render(protocol);
  }

  window.addEventListener('academy:language', renderText);

  function showCourse(protocolId) {
    protocol = findProtocol(protocolId);
    if (!protocol) return;
    motion.reset();
    content.clearNotice();
    renderText();
    view.inert = false;
    view.setAttribute('aria-hidden', 'false');
    view.classList.add('open');
  }

  function hideClassroom() {
    motion.reset();
    view.classList.remove('open');
    view.inert = true;
    view.setAttribute('aria-hidden', 'true');
  }

  renderText();
  return { showCourse, hideClassroom };
}
