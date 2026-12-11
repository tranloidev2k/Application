import { ReactNode } from 'react'

type Item = { text: string; depth: number; number?: string }
type Block =
  | { type: 'paragraph'; lines: string[] }
  | { type: 'heading'; text: string }
  | { type: 'list'; ordered: boolean; items: Item[] }

const BULLET = /^(\s*)[•\-*]\s+(.*)$/
const NUMBERED = /^(\s*)(\d+)[.)]\s+(.*)$/
const DONE_LABEL = /^(Xong khi:)\s*(.*)$/i
const INLINE = /(`[^`\n]+`|https?:\/\/[^\s<>()]+[^\s<>().,;:!?'"])/g

const isHeading = (line: string) => line.length <= 40 && line.endsWith(':') && !BULLET.test(line) && !NUMBERED.test(line)

function parse(note: string): Block[] {
  const blocks: Block[] = []
  let current: Block | null = null
  const flush = () => { if (current) blocks.push(current); current = null }
  for (const raw of note.replace(/\r\n?/g, '\n').split('\n')) {
    const line = raw.replace(/\s+$/, '')
    if (!line.trim()) { flush(); continue }
    const bullet = BULLET.exec(line)
    const numbered = bullet ? null : NUMBERED.exec(line)
    if (bullet || numbered) {
      const ordered = !!numbered
      const indent = (bullet ? bullet[1] : numbered![1]).replace(/\t/g, '  ').length
      const item: Item = bullet ? { text: bullet[2], depth: indent >= 2 ? 1 : 0 } : { text: numbered![3], depth: indent >= 2 ? 1 : 0, number: numbered![2] }
      // A nested bullet under a numbered item stays in that list.
      if (current?.type === 'list' && (current.ordered === ordered || item.depth > 0)) current.items.push(item)
      else { flush(); current = { type: 'list', ordered, items: [item] } }
      continue
    }
    if (isHeading(line.trim())) { flush(); blocks.push({ type: 'heading', text: line.trim().slice(0, -1) }); continue }
    // An indented line right after a list item continues that item.
    if (current?.type === 'list' && /^\s/.test(raw)) { const last = current.items[current.items.length - 1]; last.text += ` ${line.trim()}`; continue }
    if (current?.type !== 'paragraph') { flush(); current = { type: 'paragraph', lines: [] } }
    current.lines.push(line.trim())
  }
  flush()
  return blocks
}

/** Inline `code` and http(s) links; everything else stays plain text. */
function inline(text: string): ReactNode[] {
  return text.split(INLINE).map((part, index) => {
    if (index % 2 === 0) return part
    if (part.startsWith('`')) return <code key={index}>{part.slice(1, -1)}</code>
    return <a key={index} href={part} target="_blank" rel="noopener noreferrer">{part}<span className="sr-only"> (mở trong tab mới)</span></a>
  })
}

function ItemText({ text }: { text: string }) {
  const done = DONE_LABEL.exec(text)
  if (done) return <span className="note-done"><strong>{done[1]}</strong> {inline(done[2])}</span>
  return <>{inline(text)}</>
}

function List({ ordered, items }: { ordered: boolean; items: Item[] }) {
  // Group depth-1 items under the item before them.
  const groups: { item: Item; children: Item[] }[] = []
  for (const item of items) {
    if (item.depth > 0 && groups.length) groups[groups.length - 1].children.push(item)
    else groups.push({ item, children: [] })
  }
  const Tag = ordered ? 'ol' : 'ul'
  return <Tag className="note-list">
    {groups.map((group, index) => <li key={index} value={ordered && group.item.number ? Number(group.item.number) : undefined}>
      <ItemText text={group.item.text} />
      {group.children.length > 0 && <ul className="note-list nested">
        {group.children.map((child, childIndex) => <li key={childIndex}><ItemText text={child.text} /></li>)}
      </ul>}
    </li>)}
  </Tag>
}

/**
 * A plain-text note shown with its structure: blank lines split paragraphs, '• ' / '- ' lines become a list (indent
 * two spaces to nest), '1. ' lines a numbered list, a short line ending in ':' a small heading, and a 'Xong khi:' item
 * stands out as the check for done. `code` and http(s) links are rendered inline. Built from React nodes only.
 */
export function NoteText({ note }: { note: string }) {
  return <div className="note-text">
    {parse(note).map((block, index) => {
      if (block.type === 'heading') return <h4 key={index}>{inline(block.text)}</h4>
      if (block.type === 'list') return <List key={index} ordered={block.ordered} items={block.items} />
      return <p key={index}>{block.lines.map((line, lineIndex) => <span key={lineIndex}>{lineIndex > 0 && <br />}<ItemText text={line} /></span>)}</p>
    })}
  </div>
}
