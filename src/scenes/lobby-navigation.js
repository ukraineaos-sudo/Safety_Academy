import { clearOpenProtocol, protocolIdFromSourceTitle, storeOpenProtocol } from '../data/protocol-id.js';

// RU: Направляет доступное крыло в существующий коридор и передаёт ID протокола.
// EN: Routes the available wing to the corridor and forwards the protocol id.
window.addEventListener('academy:navigate', event => {
  if (event.detail.wingId !== 'protocols') return;
  if (event.detail.scene !== 'corridor' && event.detail.scene !== 'classroom') return;
  event.preventDefault();

  if (event.detail.scene === 'classroom') {
    const protocolId = event.detail.protocolId
      || protocolIdFromSourceTitle(event.detail.courseTitle)
      || null;
    if (!protocolId) return;
    storeOpenProtocol({
      wingId: 'protocols',
      protocolId,
      scene: 'classroom'
    });
  } else {
    clearOpenProtocol();
  }

  window.location.href = 'corridor.html';
});
