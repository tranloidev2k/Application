'use client'

import { MouseEvent, useCallback, useMemo, useState } from 'react'

/**
 * Which rows of a list are selected. A plain click toggles one row and becomes the anchor; Shift+click selects every
 * row between the anchor and the clicked one (`order` is the list as shown). Keys that are no longer in `order` drop
 * out of the selection by derivation, so a filtered-away row never stays selected unseen.
 */
export function useRowSelection(order: string[]) {
  const [chosen, setChosen] = useState<string[]>([])
  const [anchor, setAnchor] = useState<string | null>(null)
  const selected = useMemo(() => {
    const present = new Set(order)
    return chosen.filter(key => present.has(key))
  }, [chosen, order])

  const toggle = useCallback((key: string, event?: MouseEvent | { shiftKey: boolean }) => {
    if (event?.shiftKey && anchor && order.includes(anchor)) {
      const from = order.indexOf(anchor)
      const to = order.indexOf(key)
      const range = order.slice(Math.min(from, to), Math.max(from, to) + 1)
      setChosen(current => [...new Set([...current, ...range])])
    } else {
      setChosen(current => current.includes(key) ? current.filter(item => item !== key) : [...current, key])
    }
    setAnchor(key)
  }, [anchor, order])

  const clear = useCallback(() => { setChosen([]); setAnchor(null) }, [])
  const selectAll = useCallback(() => setChosen(order), [order])

  return { selected, isSelected: (key: string) => selected.includes(key), toggle, clear, selectAll }
}
