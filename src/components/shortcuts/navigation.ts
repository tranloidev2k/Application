/**
 * J/K list navigation, shared by every list and board: a row or card marks itself with `data-nav-item` (and a
 * `data-nav-key` the page can act on), and the element that should take focus inside it with `data-nav-focus`
 * (the row's link or face). Without one, the item itself is focused.
 */
export const NAV_ITEM = 'data-nav-item'
export const NAV_KEY = 'data-nav-key'
export const NAV_FOCUS = 'data-nav-focus'

const navItems = () => Array.from(document.querySelectorAll<HTMLElement>(`main [${NAV_ITEM}]`)).filter(element => element.getClientRects().length > 0)

const focusTarget = (item: HTMLElement) => item.querySelector<HTMLElement>(`[${NAV_FOCUS}]`) ?? item

/** The list row or card that holds focus, if any. */
export const activeNavItem = () => {
  const active = document.activeElement
  return active instanceof Element ? active.closest<HTMLElement>(`[${NAV_ITEM}]`) : null
}

/** Moves focus to the next (1) or previous (-1) row; from outside a list, J starts at the first and K at the last. */
export function moveNavFocus(direction: 1 | -1) {
  const items = navItems()
  if (!items.length) return false
  const current = activeNavItem()
  const index = current ? items.indexOf(current) : -1
  const next = index < 0 ? (direction === 1 ? 0 : items.length - 1) : Math.min(items.length - 1, Math.max(0, index + direction))
  const target = focusTarget(items[next])
  target.focus({ preventScroll: true })
  target.scrollIntoView({ block: 'nearest' })
  return true
}
