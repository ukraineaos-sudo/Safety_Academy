import { mountSiteHeader } from "./site/site-header.js";
import { mountSiteFooter } from "./site/site-footer.js";
import { CookieManager } from "./cookies/cookie-manager.js";
import { mountCorridor } from "./scenes/corridor.js";
document.getElementById("toLobby").addEventListener("click", () => { window.location.href = "index.html"; });
mountSiteHeader(document.getElementById('siteHeader'), 'corridor');
mountSiteFooter(document.getElementById('siteFooter'));

// RU: Нижние контролы коридора должны оставаться в первом экране при любой высоте шапки.
// EN: Keep corridor foot controls inside the first screen for any header height.
function syncCorridorSceneHeight() {
  const header = document.getElementById('siteHeader');
  if (!header) return;
  document.documentElement.style.setProperty('--sa-shell-header-height', `${header.offsetHeight}px`);
}
syncCorridorSceneHeight();
window.addEventListener('resize', syncCorridorSceneHeight);
if (typeof ResizeObserver !== 'undefined') {
  new ResizeObserver(syncCorridorSceneHeight).observe(document.getElementById('siteHeader'));
}
document.addEventListener('academy:language', syncCorridorSceneHeight);

document.addEventListener('click', event => {
  const target = event.target.closest('#siteHeader button[data-action], #siteFooter button[data-action], #siteFooter button[data-wing]');
  if (!target) return;
  if (target.dataset.action === 'cookies') { CookieManager.open(); return; }
  if (target.dataset.wing) {
    sessionStorage.setItem('academy:lobby-action', `wing:${target.dataset.wing}`);
  } else if (target.dataset.action === 'info') {
    sessionStorage.setItem('academy:lobby-action', `action:info:${target.dataset.info || ''}`);
  } else {
    sessionStorage.setItem('academy:lobby-action', `action:${target.dataset.action}`);
  }
  location.href = 'index.html';
});
mountCorridor();

// RU: Мобильный переход к SiteFooter и обратно к сцене без смены камеры.
// EN: Mobile jump to SiteFooter and back to the scene without changing the camera.
(function mountShellJumps() {
  const footer = document.getElementById('siteFooter');
  const scene = document.getElementById('corridorScene');
  const toFooter = document.getElementById('toFooter');
  const toScene = document.getElementById('toScene');
  if (!footer || !scene || !toFooter || !toScene) return;

  toFooter.addEventListener('click', () => {
    footer.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
  toScene.addEventListener('click', () => {
    scene.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  function syncJumpVisibility() {
    const sceneBox = scene.getBoundingClientRect();
    const showReturn = sceneBox.top < -Math.min(100, sceneBox.height / 4);
    toScene.hidden = !showReturn;
    toScene.classList.toggle('is-visible', showReturn);
  }
  addEventListener('scroll', syncJumpVisibility, { passive: true });
  addEventListener('resize', syncJumpVisibility);
  syncJumpVisibility();
})();
