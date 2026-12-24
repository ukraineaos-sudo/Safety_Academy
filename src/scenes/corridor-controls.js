// RU: Управляет видимостью панели движения коридора.
// EN: Controls visibility of the corridor movement panel.
export function createCorridorControls(element) {
  return {
    hide() { element.classList.add("hidden"); },
    show() { element.classList.remove("hidden"); }
  };
}
