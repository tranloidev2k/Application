/** True while the user is typing in a field, where single-letter shortcuts must not fire. */
export const isTyping = (target: EventTarget | null) => target instanceof HTMLElement
  && (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))

/** True while a modal dialog or side panel is open. */
export const dialogOpen = () => !!document.querySelector('[data-dialog-layer]')
