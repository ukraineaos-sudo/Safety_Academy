const fontFiles = [
  ['Cormorant Door', 'CormorantGaramond-Regular.ttf', { weight: '300 700' }],
  ['Cormorant Door', 'CormorantGaramond-Italic.ttf', { style: 'italic', weight: '300 700' }]
];

// RU: Загружает шрифты до создания текстур дверей, не блокируя коридор при ошибке сети.
// EN: Loads fonts before door textures are drawn without blocking the corridor on network failure.
export async function loadDoorFonts() {
  const results = await Promise.allSettled(fontFiles.map(async ([family, file, options]) => {
    const url = new URL(`../../assets/fonts/${file}`, import.meta.url);
    const face = new FontFace(family, `url("${url.href}")`, options);
    document.fonts.add(await face.load());
  }));
  if (results.some(result => result.status === 'rejected')) console.warn('Door fonts unavailable; using browser fonts.');
}
