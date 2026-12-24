import { findProtocol, isProtocolAvailable, protocols } from './protocol-registry.js';

const STORAGE_KEY = 'academy:open-protocol';

// RU: Возвращает стабильный ID по названию протокола.
// EN: Returns the stable ID for a protocol title.
export function protocolIdFromSourceTitle(sourceTitle) {
  return findProtocol(sourceTitle)?.id ?? null;
}

// RU: Возвращает позицию протокола в порядке отображения.
// EN: Returns the protocol position in display order.
export function protocolIndexFromId(protocolId) {
  return protocols.findIndex(protocol => protocol.id === protocolId);
}

export function storeOpenProtocol({ wingId, protocolId, scene = 'classroom' }) {
  if (wingId !== 'protocols' || !isProtocolAvailable(findProtocol(protocolId))) return false;
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ wingId, protocolId, scene }));
    return true;
  } catch {
    return false;
  }
}

export function consumeOpenProtocol() {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    sessionStorage.removeItem(STORAGE_KEY);
    const data = JSON.parse(raw);
    if (!data || data.wingId !== 'protocols' || !isProtocolAvailable(findProtocol(data.protocolId))) return null;
    return data;
  } catch {
    try { sessionStorage.removeItem(STORAGE_KEY); } catch {}
    return null;
  }
}

// RU: Сбрасывает отложенное открытие, чтобы вход в крыло не поднимал старый протокол.
// EN: Clears a pending open so a wing entry cannot revive a stale protocol.
export function clearOpenProtocol() {
  try { sessionStorage.removeItem(STORAGE_KEY); } catch {}
}

export { STORAGE_KEY };
