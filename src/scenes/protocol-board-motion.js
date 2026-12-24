// One board surface: preserve the desktop transform and expand its panel layout on mobile.
export function createBoardMotion($) {
  const view = $('classView'), board = $('classBoard'), panel = $('boardZoom'), shade = $('boardShade');
  const mouse = matchMedia('(hover: hover) and (pointer: fine)'), reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const mobile = matchMedia('(max-width:700px), (hover:none) and (pointer:coarse)');
  const hintKey = 'academy:protocol-board-opened';
  let boardOpened = false;
  try { boardOpened = sessionStorage.getItem(hintKey) === 'true'; } catch {}
  let expanded = false, timer;
  function updateHint() { board.classList.toggle('board-hint', mobile.matches && !boardOpened); }
  function geometry() {
    const a = board.getBoundingClientRect(), v = view.getBoundingClientRect();
    const w = mobile.matches ? view.clientWidth * .965 : Math.min(view.clientWidth * .85, 1060, (view.clientHeight - 24) * a.width / a.height);
    const h = mobile.matches ? Math.min(view.clientHeight * .82, 680) : w * a.height / a.width;
    const startX=a.left-v.left, startY=a.top-v.top;
    const center=(start,small,big,limit)=>Math.max(1, Math.min(limit-big-1, start+(small-big)/2));
    return { x:center(startX,a.width,w,v.width), y:center(startY,a.height,h,v.height), w,h,startX,startY,scale:a.width/w };
  }
  function place(open) {
    const g = geometry();
    if (mobile.matches) {
      const a = board.getBoundingClientRect();
      panel.style.transform = 'none';
      panel.style.left = (open ? g.x : g.startX) + 'px';
      panel.style.top = (open ? g.y : g.startY) + 'px';
      panel.style.width = (open ? g.w : a.width) + 'px';
      panel.style.height = (open ? g.h : a.height) + 'px';
    } else {
      panel.style.left = panel.style.top = '0';
      panel.style.width = g.w + 'px'; panel.style.height = g.h + 'px';
      panel.style.transform = open ? `translate(${g.x}px,${g.y}px) scale(1)` : `translate(${g.startX}px,${g.startY}px) scale(${g.scale})`;
    }
  }
  function finish() {
    if (expanded) return;
    clearTimeout(timer); panel.hidden = shade.hidden = true; board.style.opacity = '';
  }
  function open(keyboard = false, userActivation = false) {
    if (view.inert || expanded) return;
    if (userActivation && mobile.matches) {
      boardOpened = true;
      try { sessionStorage.setItem(hintKey, 'true'); } catch {}
      updateHint();
    }
    clearTimeout(timer);
    if (panel.hidden) {
      place(false); panel.hidden = shade.hidden = false;
      void panel.offsetWidth;
    }
    expanded = true; board.style.opacity = '0'; board.setAttribute('aria-expanded','true');
    panel.inert = false; panel.classList.add('expanded'); shade.classList.add('expanded');
    place(true);
    if (keyboard) panel.querySelector('.board-card').focus({preventScroll:true});
  }
  function close() {
    if (!expanded) return;
    expanded = false; board.setAttribute('aria-expanded','false');
    if (panel.contains(document.activeElement)) board.focus({preventScroll:true});
    panel.inert = true; panel.classList.remove('expanded'); shade.classList.remove('expanded');
    place(false); if (reduce.matches) finish(); else timer = setTimeout(finish, 1550);
  }
  function reset() {
    expanded = false; panel.inert = true;
    panel.classList.remove('expanded'); shade.classList.remove('expanded');
    board.setAttribute('aria-expanded','false'); updateHint(); finish();
  }
  function inside(e,r) { return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom; }
  // Test the original + final hit areas, not moving card boundaries. Hover reversals use the current CSS transform.
  view.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse' || !mouse.matches || view.inert) return;
    const start = board.getBoundingClientRect();
    if (!expanded) { if (inside(e,start)) open(); return; }
    const g = geometry(), v = view.getBoundingClientRect();
    const target = {left:v.left+g.x,top:v.top+g.y,right:v.left+g.x+g.w,bottom:v.top+g.y+g.h};
    if (!inside(e,target) && !inside(e,start)) close();
  });
  view.addEventListener('pointerleave', e => { if (e.pointerType==='mouse' && mouse.matches) close(); });
  board.addEventListener('click', () => open(false,true));
  board.addEventListener('keydown', e => {
    if(e.key==='Enter' || e.key===' ') { e.preventDefault(); open(true,true); }
  });
  shade.addEventListener('click', close); $('boardClose').addEventListener('click', close);
  view.addEventListener('keydown', e => {
    if(e.key==='Escape' && expanded) {e.preventDefault();e.stopPropagation();close();board.focus({preventScroll:true});}
  });
  panel.addEventListener('transitionend', e => { if(e.target===panel && (mobile.matches ? e.propertyName==='height' : e.propertyName==='transform')) finish(); });
  new ResizeObserver(() => { if(!panel.hidden) place(expanded); }).observe(view);
  mobile.addEventListener('change', updateHint);
  updateHint();
  return {close,reset};
}
