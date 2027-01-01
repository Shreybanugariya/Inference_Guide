import { Fragment, useState } from 'react'
import { CreatorCredit } from '@/components/ui/CreatorCredit'
import { Link, NavLink, useLocation, useParams } from 'react-router'
import { TRACKS, type Module, type Track, type TrackId } from '@/content/curriculum'
import { useProgress } from '@/lib/progress/store'
import { dueCards } from '@/lib/review'
import { ThemeToggle } from '@/components/ui/ThemeToggle'
import { Wordmark } from '@/components/ui/Logo'

const HIDE_KEY = 'inference-atlas:hide-planned'
/** Friendly section names for the side menu. */
const LABEL: Record<TrackId, string> = { inference: 'Inference engineering', hardware: 'Learning about GPUs', finetune: 'Fine-tuning', ddia: 'Data systems (DDIA)' }

/** The basics part of the inference track is shown under "Get started", not under the track. */
const START_PART = 'S'
const startPart = TRACKS.find((t) => t.id === 'inference')!.parts.find((p) => p.id === START_PART)!
const inferenceTrack = TRACKS.find((t) => t.id === 'inference')!
const JOURNEY_AFTER = 'primer'

type SectionId = 'start' | TrackId

/** Planned lessons are hidden by default until more of the course is written. */
function readHide(): boolean {
  try {
    return localStorage.getItem(HIDE_KEY) !== '0'
  } catch {
    return true
  }
}

/** Which menu section the current page belongs to, so it can be highlighted and opened. */
function useActiveSection(): SectionId | undefined {
  const { pathname } = useLocation()
  const { track, slug } = useParams()
  if (pathname === '/journey') return 'start'
  const t = TRACKS.find((x) => x.id === track)
  if (!t) return undefined
  if (t.id === 'inference' && slug && startPart.modules.some((m) => m.slug === slug)) return 'start'
  return t.id
}

export function Sidebar({ onSearch }: { onSearch: () => void }) {
  const active = useActiveSection()
  const [hidePlanned, setHidePlanned] = useState(readHide)
  const [open, setOpen] = useState<Set<SectionId>>(() => new Set<SectionId>(['start', active ?? 'inference']))
  const [lastActive, setLastActive] = useState(active)
  if (active !== lastActive) {
    // Opening a lesson in another section opens that section too.
    setLastActive(active)
    if (active && !open.has(active)) setOpen(new Set(open).add(active))
  }
  const { completed, quiz } = useProgress()
  const due = dueCards(quiz, new Date()).length

  const toggleOpen = (id: SectionId) =>
    setOpen((s) => {
      const next = new Set(s)
      if (!next.delete(id)) next.add(id)
      return next
    })

  const toggleHide = () => {
    setHidePlanned((h) => {
      try {
        localStorage.setItem(HIDE_KEY, h ? '0' : '1')
      } catch {
        // ignore
      }
      return !h
    })
  }

  const shown = (mods: Module[]) => (hidePlanned ? mods.filter((m) => m.status === 'ready') : mods)
  const lessonLink = (trackId: TrackId, m: Module) => (
    <LessonLink key={m.slug} to={`/${trackId}/${m.slug}`} title={m.title} state={completed[`${trackId}/${m.slug}`] ? 'done' : m.status === 'ready' ? 'ready' : 'planned'} />
  )
  const startModules = shown(startPart.modules)
  const startDone = startPart.modules.filter((m) => completed[`inference/${m.slug}`]).length

  return (
    <nav className="flex flex-col gap-1 p-4 text-sm" aria-label="Main">
      <div className="mb-3 flex items-center justify-between gap-2 px-1">
        <Link to="/">
          <Wordmark />
        </Link>
      </div>
      <button
        type="button"
        onClick={onSearch}
        className="mb-2 flex items-center justify-between rounded-lg border border-slate-800 bg-slate-900/50 px-3 py-2 text-left text-slate-500 hover:border-slate-700 hover:text-slate-300"
      >
        <span>Search lessons, terms</span>
        <kbd className="rounded border border-slate-700 px-1.5 font-mono text-[10px]">Ctrl K</kbd>
      </button>
      <NavItem to="/" end>
        Today
      </NavItem>
      <NavItem to="/review">
        <span className="flex w-full items-center justify-between">
          Review
          {due > 0 && <span className="font-mono text-[11px] text-slate-500">{due} due</span>}
        </span>
      </NavItem>
      <NavItem to="/glossary">Glossary</NavItem>

      <Section
        id="start"
        title="Get started"
        meta={`${startDone}/${startPart.modules.length} done`}
        active={active === 'start'}
        open={open.has('start')}
        onToggle={() => toggleOpen('start')}
      >
        {startModules.map((m) => (
          <Fragment key={m.slug}>
            {lessonLink('inference', m)}
            {m.slug === JOURNEY_AFTER && <LessonLink to="/journey" title="Prompt to output journey" state="ready" />}
          </Fragment>
        ))}
      </Section>

      <div className="mt-3 flex items-center justify-between px-2">
        <h2 className="text-[10px] font-semibold tracking-wider text-slate-500 uppercase">Tracks</h2>
        <button type="button" onClick={toggleHide} aria-pressed={!hidePlanned} className="text-[11px] text-slate-500 underline-offset-2 hover:text-slate-300 hover:underline">
          {hidePlanned ? 'Show planned' : 'Hide planned'}
        </button>
      </div>
      {TRACKS.map((t) => (
        <TrackSection
          key={t.id}
          track={t}
          active={active === t.id}
          open={open.has(t.id)}
          onToggle={() => toggleOpen(t.id)}
          hidePlanned={hidePlanned}
          renderLesson={lessonLink}
        />
      ))}

      <div className="mt-4 flex items-center justify-between border-t border-slate-800 px-1 pt-4">
        <ThemeToggle />
        <span className="flex gap-2 text-[10px] text-slate-500">
          <span className="flex items-center gap-1"><span className="h-1.5 w-1.5 rounded-full bg-sky-400" />ready</span>
          <span className="flex items-center gap-1"><span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />done</span>
        </span>
      </div>
      <CreatorCredit />
    </nav>
  )
}

/** A labelled, collapsible menu section. The section you are in is marked with an accent bar and "you are here". */
function Section({ id, title, meta, active, open, onToggle, href, children }: { id: string; title: string; meta: string; active: boolean; open: boolean; onToggle: () => void; href?: string; children: React.ReactNode }) {
  const bodyId = `menu-${id}`
  const heading = (
    <span className="min-w-0 flex-1">
      <span className={`block text-[13px] leading-tight font-semibold ${active ? 'text-sky-100' : 'text-slate-200'}`}>{title}</span>
      <span className="block font-mono text-[10px] text-slate-500">{active ? <span className="text-sky-300">you are here &middot; {meta}</span> : meta}</span>
    </span>
  )
  return (
    <section className={`mt-1 rounded-lg border-l-2 ${active ? 'border-sky-400 bg-sky-500/[0.05]' : 'border-transparent'}`} aria-label={title}>
      <div className="flex items-center">
        {href ? (
          <Link to={href} className="min-w-0 flex-1 rounded-md px-2 py-1.5 hover:bg-slate-800/40">
            {heading}
          </Link>
        ) : (
          <button type="button" onClick={onToggle} aria-expanded={open} aria-controls={bodyId} className="min-w-0 flex-1 rounded-md px-2 py-1.5 text-left hover:bg-slate-800/40">
            {heading}
          </button>
        )}
        <button type="button" onClick={onToggle} aria-expanded={open} aria-controls={bodyId} aria-label={`${open ? 'Collapse' : 'Expand'} ${title}`} className="mr-1 rounded-md px-2 py-1.5 text-slate-500 hover:text-slate-200">
          <span aria-hidden className={`inline-block text-base leading-none transition-transform ${open ? 'rotate-90' : ''}`}>
            &#9656;
          </span>
        </button>
      </div>
      {open && (
        <div id={bodyId} className="pb-1.5 pl-1">
          {children}
        </div>
      )}
    </section>
  )
}

function TrackSection({ track, active, open, onToggle, hidePlanned, renderLesson }: { track: Track; active: boolean; open: boolean; onToggle: () => void; hidePlanned: boolean; renderLesson: (trackId: TrackId, m: Module) => React.ReactNode }) {
  const { completed } = useProgress()
  const parts = (track === inferenceTrack ? track.parts.filter((p) => p.id !== START_PART) : track.parts)
    .map((p) => ({ ...p, modules: hidePlanned ? p.modules.filter((m) => m.status === 'ready') : p.modules }))
    .filter((p) => p.modules.length > 0)
  const mods = track.parts.filter((p) => track !== inferenceTrack || p.id !== START_PART).flatMap((p) => p.modules)
  const done = mods.filter((m) => completed[`${track.id}/${m.slug}`]).length
  const planned = mods.filter((m) => m.status !== 'ready').length
  return (
    <Section id={track.id} title={LABEL[track.id]} meta={`${done}/${mods.length} done`} active={active} open={open} onToggle={onToggle} href={`/${track.id}`}>
      {parts.length === 0 && <p className="px-2 py-2 text-xs text-slate-500">Lessons are coming soon.</p>}
      {parts.map((part) => (
        <div key={part.id} className="mb-1.5">
          <h3 className="px-2 pt-2 pb-1 text-[10px] font-semibold tracking-wider text-slate-500 uppercase">{part.title}</h3>
          {part.modules.map((m) => renderLesson(track.id, m))}
        </div>
      ))}
      {hidePlanned && planned > 0 && parts.length > 0 && <p className="px-2 pt-1 text-[11px] text-slate-500">+ {planned} more coming soon</p>}
    </Section>
  )
}

function LessonLink({ to, title, state }: { to: string; title: string; state: 'done' | 'ready' | 'planned' }) {
  const planned = state === 'planned'
  return (
    <NavLink
      to={to}
      className={({ isActive }) =>
        `flex items-start gap-2 rounded-md px-2 py-1 leading-snug ${
          isActive ? 'bg-sky-500/10 text-sky-200' : planned ? 'text-slate-500/80 hover:bg-slate-800/30 hover:text-slate-400' : 'font-medium text-slate-200 hover:bg-slate-800/60'
        }`
      }
    >
      <span className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${state === 'done' ? 'bg-emerald-400' : planned ? 'border border-slate-600' : 'bg-sky-400'}`} aria-hidden />
      <span className="flex-1">{title}</span>
      {planned && <span className="mt-0.5 shrink-0 rounded bg-slate-800/80 px-1 text-[9px] font-semibold tracking-wide text-slate-500 uppercase">soon</span>}
    </NavLink>
  )
}

function NavItem({ to, end, children }: { to: string; end?: boolean; children: React.ReactNode }) {
  return (
    <NavLink to={to} end={end} className={({ isActive }) => `flex rounded-md px-2 py-1.5 ${isActive ? 'bg-sky-500/10 text-sky-200' : 'text-slate-300 hover:bg-slate-800/60'}`}>
      {children}
    </NavLink>
  )
}
