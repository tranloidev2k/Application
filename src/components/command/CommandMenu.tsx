'use client'

import { createContext, KeyboardEvent, ReactNode, useCallback, useContext, useEffect, useId, useMemo, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Bookmark, BriefcaseBusiness, CalendarDays, CalendarPlus, House, Keyboard, ListPlus, ListTodo, Moon, Plus, Search, Settings, Sun } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { useAppData } from '../../context/AppDataContext'
import { STATUS_META } from '../../types'
import type { Application } from '../../types'
import { isActiveApplication } from '../../utils/status'
import { interviewHref, requestCreate } from '../create/createRequest'
import { useThemeChoice } from '../theme/useThemeChoice'
import { openShortcutsSheet } from '../shortcuts/KeyboardShortcuts'
import { openSavedView, useSavedViews } from '../../features/applications/list/savedViews'
import { DIALOG_LAYER, useDialogFocus } from '../ui/useDialogFocus'

/** `pick-interview`: choose the application a new interview belongs to. */
export type CommandMode = 'all' | 'pick-interview'

type Command = { id: string; group: string; label: string; hint?: string; icon: LucideIcon; keywords?: string; run: () => void }

const CommandMenuContext = createContext<{ openCommandMenu: (mode?: CommandMode) => void }>({ openCommandMenu: () => {} })

/** Opens the command menu from anywhere (the topbar search, the 'Tạo' menu). */
export const useCommandMenu = () => useContext(CommandMenuContext)

/** Lower case, without Vietnamese tone marks, so 'phong van' finds 'Phỏng vấn'. */
const fold = (text: string) => text.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'd').toLowerCase()

const matches = (query: string, ...fields: (string | undefined)[]) => {
  const haystack = fold(fields.filter(Boolean).join(' '))
  return fold(query).split(/\s+/).filter(Boolean).every(word => haystack.includes(word))
}

/** Provides the command menu (Ctrl/Cmd+K) to the whole app. */
export function CommandMenuProvider({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<CommandMode | null>(null)
  const openCommandMenu = useCallback((next: CommandMode = 'all') => setMode(next), [])

  useEffect(() => {
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key.toLowerCase() !== 'k' || !(event.metaKey || event.ctrlKey) || event.altKey || event.shiftKey) return
      event.preventDefault()
      setMode(current => current ? null : 'all')
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [])

  const value = useMemo(() => ({ openCommandMenu }), [openCommandMenu])
  return <CommandMenuContext.Provider value={value}>
    {children}
    {mode && <CommandDialog key={mode} mode={mode} onClose={() => setMode(null)} onMode={setMode} />}
  </CommandMenuContext.Provider>
}

const PAGES: { label: string; href: string; icon: LucideIcon; keywords: string }[] = [
  { label: 'Hôm nay', href: '/', icon: House, keywords: 'tong quan dashboard trang chu' },
  { label: 'Công việc', href: '/tasks', icon: ListTodo, keywords: 'viec can lam task' },
  { label: 'Lịch công việc', href: '/calendar', icon: CalendarDays, keywords: 'lich calendar tuan thang' },
  { label: 'Đơn ứng tuyển', href: '/applications', icon: BriefcaseBusiness, keywords: 'don ung tuyen applications danh sach bang' },
  { label: 'Tài khoản', href: '/account', icon: Settings, keywords: 'tai khoan cai dat settings giao dien' },
]

const byRecent = (a: Application, b: Application) => b.updatedAt.localeCompare(a.updatedAt)

function CommandDialog({ mode, onClose, onMode }: { mode: CommandMode; onClose: () => void; onMode: (mode: CommandMode) => void }) {
  const router = useRouter()
  const { applications } = useAppData()
  const { resolved, setChoice } = useThemeChoice()
  const savedViews = useSavedViews()
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const dialogRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const listId = useId()
  useDialogFocus(dialogRef, onClose, () => inputRef.current)

  const go = useCallback((href: string) => { onClose(); router.push(href) }, [onClose, router])

  const commands = useMemo(() => {
    const live = applications.filter(app => !app.deletedAt)
    const appCommand = (app: Application, group: string, href: string): Command => ({
      id: `app-${app.id}`, group, label: `${app.jobTitle} · ${app.companyName}`, hint: STATUS_META[app.status].label,
      icon: BriefcaseBusiness, keywords: app.source, run: () => go(href),
    })
    if (mode === 'pick-interview') {
      const ordered = [...live].sort((a, b) => Number(isActiveApplication(b)) - Number(isActiveApplication(a)) || byRecent(a, b))
      return ordered.filter(app => !query || matches(query, app.jobTitle, app.companyName, app.source))
        .slice(0, 12).map(app => appCommand(app, 'Chọn đơn', interviewHref(app.id)))
    }
    const create: Command[] = [
      { id: 'new-application', group: 'Tạo mới', label: 'Thêm đơn ứng tuyển', icon: Plus, keywords: 'tao moi don', run: () => { onClose(); requestCreate('application', href => router.push(href)) } },
      { id: 'new-task', group: 'Tạo mới', label: 'Thêm việc', icon: ListPlus, keywords: 'tao moi viec cong viec task', run: () => { onClose(); requestCreate('task', href => router.push(href)) } },
      {
        id: 'new-interview', group: 'Tạo mới', label: 'Thêm lịch phỏng vấn', icon: CalendarPlus, keywords: 'tao moi phong van interview',
        run: () => { if (requestCreate('interview', href => router.push(href))) onClose(); else onMode('pick-interview') },
      },
    ]
    const pages: Command[] = PAGES.map(page => ({ id: `page-${page.href}`, group: 'Chuyển trang', label: page.label, icon: page.icon, keywords: page.keywords, run: () => go(page.href) }))
    const views: Command[] = savedViews.map(view => ({
      id: `view-${view.id}`, group: 'View đã lưu', label: view.name, hint: view.pinned ? 'Đã ghim' : undefined, icon: Bookmark, keywords: 'view bo loc da luu',
      run: () => { onClose(); openSavedView(view.params, href => router.push(href)) },
    }))
    const theme: Command[] = [{
      id: 'theme', group: 'Giao diện', label: resolved === 'dark' ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối',
      icon: resolved === 'dark' ? Sun : Moon, keywords: 'giao dien theme sang toi dark light',
      run: () => { onClose(); setChoice(resolved === 'dark' ? 'light' : 'dark') },
    }, {
      id: 'shortcuts', group: 'Giao diện', label: 'Xem phím tắt', hint: '?', icon: Keyboard, keywords: 'phim tat keyboard shortcuts',
      run: () => { onClose(); openShortcutsSheet() },
    }]
    if (!query.trim()) {
      const recent = [...live].sort(byRecent).slice(0, 5).map(app => appCommand(app, 'Đơn gần đây', `/applications/${app.id}`))
      return [...create, ...pages, ...views, ...recent, ...theme]
    }
    const found = live.filter(app => matches(query, app.jobTitle, app.companyName, app.source))
      .sort(byRecent).slice(0, 8).map(app => appCommand(app, 'Đơn ứng tuyển', `/applications/${app.id}`))
    // A group with a command whose name starts with the query comes first: 'lịch' is the Lịch page before 'Thêm lịch…'.
    const prefix = fold(query.trim())
    const groups = [create, pages, views, theme].map(group => group.filter(command => matches(query, command.label, command.keywords)))
    const rank = (group: Command[]) => group.some(command => fold(command.label).startsWith(prefix)) ? 0 : 1
    return [...found, ...groups.map((group, index) => ({ group, index })).sort((a, b) => rank(a.group) - rank(b.group) || a.index - b.index).flatMap(({ group }) => group)]
  }, [applications, go, mode, onClose, onMode, query, resolved, router, savedViews, setChoice])

  const current = Math.min(active, Math.max(commands.length - 1, 0))
  useEffect(() => {
    dialogRef.current?.querySelector(`[data-index="${current}"]`)?.scrollIntoView({ block: 'nearest' })
  }, [current])

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.nativeEvent.isComposing) return
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      if (!commands.length) return
      setActive((current + (event.key === 'ArrowDown' ? 1 : -1) + commands.length) % commands.length)
    } else if (event.key === 'Enter') {
      event.preventDefault()
      commands[current]?.run()
    } else if (event.key === 'Backspace' && !query && mode !== 'all') onMode('all')
  }

  const optionId = (index: number) => `${listId}-${index}`
  return <div className="modal-backdrop command-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) onClose() }}>
    <div ref={dialogRef} className="command-menu" {...{ [DIALOG_LAYER]: '' }} role="dialog" aria-modal="true" aria-label={mode === 'pick-interview' ? 'Chọn đơn để thêm lịch phỏng vấn' : 'Lệnh và tìm kiếm'}>
      <div className="command-input">
        <Search size={18} aria-hidden="true" />
        <input
          ref={inputRef}
          role="combobox"
          aria-expanded="true"
          aria-controls={listId}
          aria-activedescendant={commands.length ? optionId(current) : undefined}
          aria-autocomplete="list"
          value={query}
          onChange={event => { setQuery(event.target.value); setActive(0) }}
          onKeyDown={onKeyDown}
          placeholder={mode === 'pick-interview' ? 'Phỏng vấn cho đơn nào? Gõ tên công ty hoặc vị trí…' : 'Tìm đơn, chuyển trang hoặc tạo mới…'}
          spellCheck={false}
          autoComplete="off"
        />
        <kbd className="kbd">Esc</kbd>
      </div>
      <div className="command-list" id={listId} role="listbox" aria-label="Kết quả">
        {commands.length
          ? commands.map((command, index) => {
            const Icon = command.icon
            const header = index === 0 || commands[index - 1].group !== command.group
            return <div key={command.id} role="presentation">
              {header && <div className="command-group" role="presentation">{command.group}</div>}
              <div
                id={optionId(index)}
                data-index={index}
                role="option"
                aria-selected={index === current}
                className="command-item"
                onMouseMove={() => { if (index !== current) setActive(index) }}
                onClick={command.run}
              >
                <Icon size={17} aria-hidden="true" />
                <span className="command-label">{command.label}</span>
                {command.hint && <span className="command-hint">{command.hint}</span>}
              </div>
            </div>
          })
          : <p className="command-empty">{mode === 'pick-interview' && !applications.some(app => !app.deletedAt) ? 'Chưa có đơn nào. Thêm đơn ứng tuyển trước.' : 'Không tìm thấy kết quả.'}</p>}
      </div>
      <div className="command-foot" aria-hidden="true">
        <span><kbd className="kbd">↑</kbd><kbd className="kbd">↓</kbd> chọn</span>
        <span><kbd className="kbd">Enter</kbd> mở</span>
      </div>
    </div>
  </div>
}
