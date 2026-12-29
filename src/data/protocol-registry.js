// RU: Единый каталог реальных протоколов. null означает отсутствие публичного компонента.
// EN: Canonical catalogue of real protocols. null means the public component is unavailable.
export const protocols = [
  { id: 'protocol-01', order: 1,
    title: { uk: 'Організація безпечного проведення аварійно-відновлювальних робіт на енергетичному обладнанні, пошкодженому внаслідок воєнних дій', en: 'Organising safe emergency restoration work on energy equipment damaged by hostilities' },
    doorTitle: { uk: 'Аварійно-відновлювальні роботи', en: 'Emergency restoration work' },
    document: { href: 'documents/index.html?protocol=protocol-01', src: 'documents/files/protocol-01.pdf', previews: Array.from({length:13}, (_,i)=>'documents/pages/protocol-01/p'+String(i+1).padStart(2,'0')+'.webp') }, learning: { href: 'learning/?protocol=protocol-01', config: 'learning/protocols/protocol-01.json' }, assessment: {href: 'assessment/index.html?protocol=protocol-01', bank: 'assessment/banks/protocol-01.json'} },
  { id: 'protocol-02', order: 2,
    title: { uk: 'Порядок виконання організаційно-технічних заходів у пошкоджених і тимчасових системах електропостачання', en: 'Organisational and technical measures in damaged and temporary power supply systems' },
    doorTitle: { uk: 'Організаційно-технічні заходи', en: 'Technical safety measures' },
    document: { href: 'documents/index.html?protocol=protocol-02', src: 'documents/files/protocol-02.pdf', previews: Array.from({length:11}, (_,i)=>'documents/pages/protocol-02/p'+String(i+1).padStart(2,'0')+'.webp') }, learning: { href: 'learning/?protocol=protocol-02', config: 'learning/protocols/protocol-02.json' }, assessment: {href:'assessment/index.html?protocol=protocol-02', bank:'assessment/banks/protocol-02.json'} },
  { id: 'protocol-03', order: 3,
    title: { uk: 'Психосоціальна безпека під час організації аварійно-відновлювальних робіт', en: 'Psychosocial safety in organising emergency restoration work' },
    doorTitle: { uk: 'Психосоціальна безпека', en: 'Psychosocial safety' },
    document: { href: 'documents/index.html?protocol=protocol-03', src: 'documents/files/protocol-03.pdf', previews: Array.from({length:8}, (_,i)=>'documents/pages/protocol-03/p'+String(i+1).padStart(2,'0')+'.webp') }, learning: { href: 'learning/?protocol=protocol-03', config: 'learning/protocols/protocol-03.json' }, assessment: {href:'assessment/index.html?protocol=protocol-03', bank:'assessment/banks/protocol-03.json'} }
].sort((a, b) => a.order - b.order);

// RU: Ищет протокол по стабильному ID или точному названию из оригинала.
// EN: Finds a protocol by stable ID or exact original title.
export function findProtocol(value) {
  return protocols.find(protocol => value === protocol.id || value === protocol.title.uk || value === protocol.title.en) ?? null;
}

// RU: Проверяет наличие хотя бы одного публичного компонента.
// EN: Checks whether at least one public component exists.
export function isProtocolAvailable(protocol) {
  return Boolean(protocol && (protocol.document || protocol.learning || protocol.assessment));
}
