import { InputState } from './InputState.ts';
import { KeyboardInput } from './KeyboardInput.ts';
import { PointerInput } from './PointerInput.ts';
import { VirtualPad } from './VirtualPad.ts';

export interface Controls {
  state: InputState;
  pad: VirtualPad;
  pointers: PointerInput;
}

export function createControls(area: HTMLElement, screen: () => DOMRect): Controls {
  const state = new InputState();
  const pad = new VirtualPad(state);
  const keyboard = new KeyboardInput(state);
  const pointers = new PointerInput(pad, area, screen);
  keyboard.attach(window);
  pointers.attach(window);

  // Chuyển ứng dụng, khóa máy, xoay màn hình: nhả hết để nhân vật không tự chạy.
  const releaseAll = () => {
    keyboard.reset();
    pad.reset();
    state.clear();
  };
  window.addEventListener('blur', releaseAll);
  window.addEventListener('orientationchange', releaseAll);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) releaseAll();
  });
  return { state, pad, pointers };
}
