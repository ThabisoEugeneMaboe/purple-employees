import { useEffect, useState } from 'react'

export type ShiftName = 'Day' | 'Night' | 'Late'
export type DiaryKind = 'shift' | 'training' | 'meeting' | 'event' | 'leave' | 'reminder'
export type LeaveType = 'Annual' | 'Sick' | 'Family'
export type LeaveStatus =
  | 'pending'
  | 'info'
  | 'approved'
  | 'declined'
  | 'withdrawn'
  | 'cancelled'

export type EmployeeProfile = {
  email: string
  name: string
  site: string
  department: string
  shift: ShiftName
}

export type Audience = {
  sites: string[]
  departments: string[]
  shifts: ShiftName[]
}

export type DiaryEvent = {
  id: string
  title: string
  kind: DiaryKind
  date: string
  time: string
  venue: string
  audience: Audience
  ownerEmail?: string
  private: boolean
  linkedNoticeId?: string
  leaveRequestId?: string
  history: { at: string; summary: string }[]
  rsvps: { email: string; response: 'attending' | 'unavailable'; reason?: string }[]
}

export type NoticeVersion = { version: number; body: string; at: string }

export type NoticeDelivery = {
  email: string
  deliveredAt: string
  openedAt?: string
  acknowledgedAt?: string
}

export type Notice = {
  id: string
  subject: string
  audience: Audience
  priority: 'normal' | 'urgent'
  attachmentName?: string
  deadline: string
  expiresAt: string
  requiresAck: boolean
  pinned: boolean
  archived: boolean
  versions: NoticeVersion[]
  deliveries: NoticeDelivery[]
  linkedEventId?: string
}

export type NewsComment = {
  id: string
  email: string
  body: string
  reported: boolean
  removed: boolean
}

export type NewsItem = {
  id: string
  title: string
  body: string
  topic: string
  site: string
  status: 'draft' | 'scheduled' | 'published'
  scheduledFor?: string
  publishedAt?: string
  personal: boolean
  permissionGranted: boolean
  reactionsEnabled: boolean
  commentsEnabled: boolean
  commentsClosed: boolean
  reactions: { email: string; kind: string }[]
  comments: NewsComment[]
}

export type LeaveRequest = {
  id: string
  reference: string
  email: string
  type: LeaveType
  start: string
  end: string
  chargeableDays: number
  projectedBalance: number
  attachmentName?: string
  note: string
  status: LeaveStatus
  approverNote: string
  createdAt: string
  deductionApplied: boolean
}

export type Absence = {
  id: string
  reference: string
  email: string
  shiftDate: string
  shiftLabel: string
  expectedReturn: string
  status: 'open' | 'evidence-due' | 'submitted' | 'clearer-copy' | 'closed'
  certificateName?: string
  certificateData?: string
  supervisorNotified: boolean
  balanceAdjusted: boolean
  createdAt: string
}

export type HrCase = {
  id: string
  reference: string
  email: string
  kind: 'appointment' | 'query' | 'proof'
  subject: string
  detail: string
  slot?: string
  owner: string
  target: string
  status: 'open' | 'closed'
  outcome: string
  replies: { at: string; from: string; body: string }[]
  createdAt: string
}

export type VaultDoc = {
  id: string
  email: string
  category: 'Payslip' | 'IRP5' | 'Contract' | 'Training'
  title: string
  date: string
  body: string
}

export type AccessLog = {
  id: string
  at: string
  email: string
  action: string
  documentIds: string[]
}

export type EmergencyContact = {
  email: string
  name: string
  phone: string
}

type WorkplaceState = {
  events: DiaryEvent[]
  notices: Notice[]
  news: NewsItem[]
  leave: LeaveRequest[]
  balances: { email: string; type: LeaveType; days: number; updatedAt: string }[]
  absences: Absence[]
  hr: HrCase[]
  vault: VaultDoc[]
  contacts: EmergencyContact[]
  access: AccessLog[]
  slots: { id: string; when: string; takenBy?: string }[]
}

export const employees: EmployeeProfile[] = [
  {
    email: 'thandeka@youngtech.local',
    name: 'Thandeka Khambule',
    site: 'North',
    department: 'Operations',
    shift: 'Night',
  },
  {
    email: 'lerato@youngtech.local',
    name: 'Lerato Mokoena',
    site: 'North',
    department: 'Operations',
    shift: 'Day',
  },
]

const KEY = 'purple.workplace.v1'
const listeners = new Set<() => void>()

function dayOffset(days: number) {
  const date = new Date()
  date.setHours(12, 0, 0, 0)
  date.setDate(date.getDate() + days)
  return date.toISOString().slice(0, 10)
}

function stamp(daysAgo = 0) {
  const date = new Date()
  date.setDate(date.getDate() - daysAgo)
  return date.toISOString()
}

function seed(): WorkplaceState {
  const tomorrow = dayOffset(1)
  const inTen = dayOffset(10)
  return {
    events: [
      {
        id: 'event-training',
        title: 'Pre-shift training',
        kind: 'training',
        date: tomorrow,
        time: '21:00',
        venue: 'North training room',
        audience: { sites: ['North'], departments: ['Operations'], shifts: ['Night'] },
        private: false,
        history: [{ at: stamp(2), summary: 'Published for the night shift.' }],
        rsvps: [],
      },
      {
        id: 'event-bus',
        title: 'Night shift bus',
        kind: 'event',
        date: tomorrow,
        time: '19:15',
        venue: 'Main gate',
        audience: { sites: ['North'], departments: ['Operations'], shifts: ['Night'] },
        private: false,
        linkedNoticeId: 'notice-bus',
        history: [
          { at: stamp(3), summary: 'Pickup published for 18:30.' },
          { at: stamp(0), summary: 'Pickup moved to 19:15. The original entry was updated.' },
        ],
        rsvps: [],
      },
    ],
    notices: [
      {
        id: 'notice-bus',
        subject: 'Revised bus pickup',
        audience: { sites: ['North'], departments: ['Operations'], shifts: ['Night'] },
        priority: 'urgent',
        attachmentName: 'pickup-roster.pdf',
        deadline: tomorrow,
        expiresAt: inTen,
        requiresAck: true,
        pinned: true,
        archived: false,
        linkedEventId: 'event-bus',
        versions: [
          { version: 1, body: 'Night shift pickup is 18:30 at the main gate.', at: stamp(3) },
          { version: 2, body: 'Night shift pickup has moved to 19:15 at the main gate.', at: stamp(0) },
        ],
        deliveries: [
          { email: 'thandeka@youngtech.local', deliveredAt: stamp(0) },
        ],
      },
    ],
    news: [
      {
        id: 'news-north',
        title: 'North site safety week',
        body: 'Thank you to the night shift for a clear week on the ramp.',
        topic: 'Achievement',
        site: 'North',
        status: 'published',
        publishedAt: stamp(1),
        personal: false,
        permissionGranted: false,
        reactionsEnabled: true,
        commentsEnabled: true,
        commentsClosed: false,
        reactions: [],
        comments: [],
      },
    ],
    leave: [],
    balances: [
      { email: 'thandeka@youngtech.local', type: 'Annual', days: 12, updatedAt: stamp(1) },
      { email: 'thandeka@youngtech.local', type: 'Sick', days: 8, updatedAt: stamp(1) },
      { email: 'thandeka@youngtech.local', type: 'Family', days: 3, updatedAt: stamp(1) },
      { email: 'lerato@youngtech.local', type: 'Annual', days: 10, updatedAt: stamp(1) },
      { email: 'lerato@youngtech.local', type: 'Sick', days: 8, updatedAt: stamp(1) },
      { email: 'lerato@youngtech.local', type: 'Family', days: 3, updatedAt: stamp(1) },
    ],
    absences: [],
    hr: [],
    vault: [
      { id: 'pay-1', email: 'thandeka@youngtech.local', category: 'Payslip', title: 'Payslip October', date: '2026-10-25', body: 'Thandeka Khambule · October net pay demo copy.' },
      { id: 'pay-2', email: 'thandeka@youngtech.local', category: 'Payslip', title: 'Payslip November', date: '2026-11-25', body: 'Thandeka Khambule · November net pay demo copy.' },
      { id: 'pay-3', email: 'thandeka@youngtech.local', category: 'Payslip', title: 'Payslip December', date: '2026-12-15', body: 'Thandeka Khambule · December net pay demo copy.' },
      { id: 'irp-1', email: 'thandeka@youngtech.local', category: 'IRP5', title: 'IRP5 2026', date: '2026-03-01', body: 'Demo IRP5 certificate for Thandeka Khambule.' },
      { id: 'con-1', email: 'thandeka@youngtech.local', category: 'Contract', title: 'Employment contract', date: '2024-02-01', body: 'Operations · Night shift · North site.' },
      { id: 'trn-1', email: 'thandeka@youngtech.local', category: 'Training', title: 'Induction record', date: '2024-02-05', body: 'Induction completed.' },
      { id: 'pay-l', email: 'lerato@youngtech.local', category: 'Payslip', title: 'Payslip December', date: '2026-12-15', body: 'Lerato Mokoena · December net pay demo copy.' },
    ],
    contacts: [
      { email: 'thandeka@youngtech.local', name: 'Sipho Khambule', phone: '082 000 0000' },
      { email: 'lerato@youngtech.local', name: 'Dineo Mokoena', phone: '083 000 0000' },
    ],
    access: [],
    slots: [1, 2, 3].map((n) => ({
      id: `slot-${n}`,
      when: `${dayOffset(n + 1)} · 10:00`,
    })),
  }
}

function load(): WorkplaceState {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return seed()
    const parsed = JSON.parse(raw) as WorkplaceState
    if (!parsed.events || !parsed.notices) return seed()
    return parsed
  } catch {
    return seed()
  }
}

let state = load()

function emit() {
  localStorage.setItem(KEY, JSON.stringify(state))
  listeners.forEach((listener) => listener())
}

export function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function useWorkplace() {
  const [version, setVersion] = useState(0)
  useEffect(() => subscribe(() => setVersion((value) => value + 1)), [])
  return version
}

export function profileFor(email: string) {
  return employees.find((person) => person.email === email)
}

export function formatWhen(date: string, time?: string) {
  const label = new Date(`${date}T12:00:00`).toLocaleDateString('en-ZA', {
    weekday: 'short',
    day: 'numeric',
    month: 'long',
  })
  return time ? `${label} · ${time}` : label
}

export function audienceLabel(audience: Audience) {
  return `${audience.shifts.join(', ')} · ${audience.sites.join(', ')} · ${audience.departments.join(', ')}`
}

export function matchesAudience(email: string, audience: Audience) {
  const profile = profileFor(email)
  if (!profile) return false
  const siteOk = audience.sites.includes('All') || audience.sites.includes(profile.site)
  const deptOk = audience.departments.includes('All') || audience.departments.includes(profile.department)
  const shiftOk = audience.shifts.includes(profile.shift)
  return siteOk && deptOk && shiftOk
}

function worksOn(shift: ShiftName, date: string) {
  const day = new Date(`${date}T12:00:00`).getDay()
  if (shift === 'Day') return day >= 1 && day <= 5
  return day !== 0
}

export function shiftHours(shift: ShiftName) {
  if (shift === 'Day') return '06:00–14:00'
  if (shift === 'Late') return '14:00–22:00'
  return '22:00–06:00'
}

export function nextShift(email: string) {
  const profile = profileFor(email)
  if (!profile) return null
  for (let offset = 0; offset < 14; offset += 1) {
    const date = dayOffset(offset)
    if (worksOn(profile.shift, date)) {
      return { date, label: `${profile.shift} shift`, hours: shiftHours(profile.shift) }
    }
  }
  return null
}

export function nextWorkdayAfter(email: string, date: string) {
  const profile = profileFor(email)
  if (!profile) return date
  const cursor = new Date(`${date}T12:00:00`)
  for (let i = 1; i < 14; i += 1) {
    cursor.setDate(cursor.getDate() + 1)
    const iso = cursor.toISOString().slice(0, 10)
    if (worksOn(profile.shift, iso)) return iso
  }
  return date
}

export function chargeableDays(email: string, start: string, end: string) {
  const profile = profileFor(email)
  if (!profile || end < start) return 0
  let count = 0
  const cursor = new Date(`${start}T12:00:00`)
  const last = new Date(`${end}T12:00:00`)
  while (cursor <= last) {
    if (worksOn(profile.shift, cursor.toISOString().slice(0, 10))) count += 1
    cursor.setDate(cursor.getDate() + 1)
  }
  return count
}

export function visibleEvents(email: string) {
  return state.events.filter((event) => {
    if (event.ownerEmail) return event.ownerEmail === email
    if (event.private && event.leaveRequestId) {
      const request = state.leave.find((item) => item.id === event.leaveRequestId)
      return request?.email === email
    }
    return matchesAudience(email, event.audience)
  })
}

export function colleagueAvailability(email: string) {
  return state.events
    .filter((event) => event.kind === 'leave' && event.private)
    .map((event) => {
      const request = state.leave.find((item) => item.id === event.leaveRequestId)
      return request && request.email !== email && request.status === 'approved'
        ? { email: request.email, name: profileFor(request.email)?.name ?? request.email, date: event.date, end: request.end, status: 'Unavailable' }
        : null
    })
    .filter((item): item is NonNullable<typeof item> => Boolean(item))
}

export function upcomingFor(email: string) {
  const today = dayOffset(0)
  return visibleEvents(email)
    .filter((event) => event.date >= today)
    .sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`))
}

export function noticeById(id: string) {
  return state.notices.find((notice) => notice.id === id)
}

export function currentNoticeBody(notice: Notice) {
  return notice.versions[notice.versions.length - 1]?.body ?? ''
}

export function visibleNotices(email: string) {
  const today = dayOffset(0)
  return state.notices.filter((notice) => {
    if (notice.archived || notice.expiresAt < today) return false
    return matchesAudience(email, notice.audience)
  })
}

export function outstandingNotices(email: string) {
  return visibleNotices(email).filter((notice) => {
    if (!notice.requiresAck) return false
    const delivery = notice.deliveries.find((item) => item.email === email)
    return !delivery?.acknowledgedAt
  })
}

export function archivedNotices() {
  const today = dayOffset(0)
  return state.notices.filter((notice) => notice.archived || notice.expiresAt < today)
}

export function visibleNews(email: string) {
  const profile = profileFor(email)
  return state.news.filter((item) => {
    if (item.status !== 'published') return false
    if (!profile) return false
    return item.site === 'All' || item.site === profile.site
  })
}

export function allNews() {
  return state.news
}

export function balancesFor(email: string) {
  return state.balances.filter((item) => item.email === email)
}

export function leaveFor(email: string) {
  return state.leave.filter((item) => item.email === email)
}

export function allLeave() {
  return state.leave
}

export function absencesFor(email: string) {
  return state.absences.filter((item) => item.email === email)
}

export function allAbsences() {
  return state.absences
}

export function absenceOps() {
  return state.absences.map(({ certificateData: _hidden, ...rest }) => rest)
}

export function hrFor(email: string) {
  return state.hr.filter((item) => item.email === email)
}

export function allHr() {
  return state.hr
}

export function vaultFor(email: string) {
  return state.vault.filter((item) => item.email === email)
}

export function contactFor(email: string) {
  return state.contacts.find((item) => item.email === email)
}

export function accessLog() {
  return state.access
}

export function openSlots() {
  return state.slots.filter((slot) => !slot.takenBy)
}

export function openNotice(id: string, email: string) {
  const notice = state.notices.find((item) => item.id === id)
  if (!notice || !matchesAudience(email, notice.audience)) return
  const delivery = notice.deliveries.find((item) => item.email === email)
  if (delivery?.openedAt) return
  if (delivery) delivery.openedAt = new Date().toISOString()
  else {
    notice.deliveries.push({
      email,
      deliveredAt: new Date().toISOString(),
      openedAt: new Date().toISOString(),
    })
  }
  emit()
}

export function acknowledgeNotice(id: string, email: string) {
  const notice = state.notices.find((item) => item.id === id)
  const delivery = notice?.deliveries.find((item) => item.email === email)
  if (!notice || !delivery || !notice.requiresAck) return
  delivery.acknowledgedAt = new Date().toISOString()
  emit()
}

export function reviseNotice(id: string, body: string, time?: string) {
  const notice = state.notices.find((item) => item.id === id)
  if (!notice) return
  const version = (notice.versions.at(-1)?.version ?? 0) + 1
  notice.versions.push({ version, body, at: new Date().toISOString() })
  notice.deliveries.forEach((delivery) => {
    delivery.deliveredAt = new Date().toISOString()
    delete delivery.openedAt
    delete delivery.acknowledgedAt
  })
  if (time && notice.linkedEventId) {
    const event = state.events.find((item) => item.id === notice.linkedEventId)
    if (event) {
      event.history.push({
        at: new Date().toISOString(),
        summary: `Pickup moved to ${time}. The original entry was updated.`,
      })
      event.time = time
    }
  }
  emit()
}

export function publishNotice(input: {
  subject: string
  body: string
  audience: Audience
  priority: 'normal' | 'urgent'
  attachmentName?: string
  deadline: string
  expiresAt: string
  requiresAck: boolean
}) {
  const id = `notice-${Date.now()}`
  const deliveries = employees
    .filter((person) => matchesAudience(person.email, input.audience))
    .map((person) => ({ email: person.email, deliveredAt: new Date().toISOString() }))
  state.notices.unshift({
    id,
    subject: input.subject,
    audience: input.audience,
    priority: input.priority,
    attachmentName: input.attachmentName,
    deadline: input.deadline,
    expiresAt: input.expiresAt,
    requiresAck: input.requiresAck,
    pinned: input.priority === 'urgent',
    archived: false,
    versions: [{ version: 1, body: input.body, at: new Date().toISOString() }],
    deliveries,
  })
  emit()
}

export type PlannerRow = {
  date: string
  time: string
  title: string
  kind: DiaryKind
  site: string
  department: string
  shift: ShiftName
  error?: string
  duplicate?: boolean
}

const kinds: DiaryKind[] = ['shift', 'training', 'meeting', 'event', 'reminder']
const shifts: ShiftName[] = ['Day', 'Night', 'Late']

export function previewPlanner(text: string): PlannerRow[] {
  const seen = new Set<string>()
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith('#'))
    .map((line) => {
      const [date, time, title, kind, site, department, shift] = line.split('|').map((part) => part.trim())
      const row: PlannerRow = {
        date: date ?? '',
        time: time ?? '',
        title: title ?? '',
        kind: (kind as DiaryKind) ?? 'event',
        site: site ?? '',
        department: department ?? '',
        shift: (shift as ShiftName) ?? 'Day',
      }
      if (!/^\d{4}-\d{2}-\d{2}$/.test(row.date) || Number.isNaN(Date.parse(row.date))) {
        row.error = 'Date must be YYYY-MM-DD.'
      } else if (!/^\d{2}:\d{2}$/.test(row.time)) {
        row.error = 'Time must be HH:MM.'
      } else if (!row.title) {
        row.error = 'Title is required.'
      } else if (!kinds.includes(row.kind)) {
        row.error = 'Kind must be shift, training, meeting, event, or reminder.'
      } else if (!shifts.includes(row.shift)) {
        row.error = 'Shift must be Day, Night, or Late.'
      }
      const key = `${row.date}|${row.title}|${row.shift}`
      const exists = state.events.some(
        (event) => event.date === row.date && event.title === row.title && event.audience.shifts.includes(row.shift),
      )
      if (!row.error && (seen.has(key) || exists)) row.duplicate = true
      seen.add(key)
      return row
    })
}

export function publishPlanner(rows: PlannerRow[]) {
  rows
    .filter((row) => !row.error && !row.duplicate)
    .forEach((row) => {
      state.events.push({
        id: `event-${Date.now()}-${row.title}`,
        title: row.title,
        kind: row.kind,
        date: row.date,
        time: row.time,
        venue: `${row.site} site`,
        audience: { sites: [row.site], departments: [row.department], shifts: [row.shift] },
        private: row.kind === 'reminder',
        history: [{ at: new Date().toISOString(), summary: 'Published from the yearly planner.' }],
        rsvps: [],
      })
    })
  emit()
}

export function rsvp(eventId: string, email: string, response: 'attending' | 'unavailable', reason?: string) {
  const event = state.events.find((item) => item.id === eventId)
  if (!event) return
  event.rsvps = event.rsvps.filter((item) => item.email !== email)
  event.rsvps.push({ email, response, reason: reason?.trim() || undefined })
  emit()
}

export function addReminder(email: string, title: string, date: string, time: string) {
  state.events.push({
    id: `reminder-${Date.now()}`,
    title,
    kind: 'reminder',
    date,
    time,
    venue: 'Private',
    audience: { sites: [], departments: [], shifts: [] },
    ownerEmail: email,
    private: true,
    history: [{ at: new Date().toISOString(), summary: 'Personal reminder.' }],
    rsvps: [],
  })
  emit()
}

export function saveNews(item: Omit<NewsItem, 'id' | 'reactions' | 'comments'> & { id?: string }) {
  if (item.personal && !item.permissionGranted) {
    throw new Error('Personal celebrations need permission before they can be saved.')
  }
  if (item.id) {
    const existing = state.news.find((news) => news.id === item.id)
    if (existing) Object.assign(existing, item)
  } else {
    state.news.unshift({ ...item, id: `news-${Date.now()}`, reactions: [], comments: [] })
  }
  emit()
}

export function reactToNews(id: string, email: string, kind: string) {
  const item = state.news.find((news) => news.id === id)
  if (!item?.reactionsEnabled) return
  item.reactions = item.reactions.filter((reaction) => reaction.email !== email)
  item.reactions.push({ email, kind })
  emit()
}

export function commentOnNews(id: string, email: string, body: string) {
  const item = state.news.find((news) => news.id === id)
  if (!item?.commentsEnabled || item.commentsClosed) return
  item.comments.push({ id: `comment-${Date.now()}`, email, body, reported: false, removed: false })
  emit()
}

export function moderateNews(id: string, action: 'close' | 'report' | 'remove', commentId?: string) {
  const item = state.news.find((news) => news.id === id)
  if (!item) return
  if (action === 'close') item.commentsClosed = true
  const comment = item.comments.find((entry) => entry.id === commentId)
  if (comment && action === 'report') comment.reported = true
  if (comment && action === 'remove') comment.removed = true
  emit()
}

export function submitLeave(input: {
  email: string
  type: LeaveType
  start: string
  end: string
  note: string
  attachmentName?: string
}) {
  const days = chargeableDays(input.email, input.start, input.end)
  const balance = state.balances.find((item) => item.email === input.email && item.type === input.type)
  const overlap = state.leave.some(
    (item) =>
      item.email === input.email &&
      !['declined', 'withdrawn', 'cancelled'].includes(item.status) &&
      item.start <= input.end &&
      item.end >= input.start,
  )
  if (overlap) throw new Error('These dates overlap a request that is already open.')
  if (!balance || days > balance.days) throw new Error('The projected balance is not enough for these dates.')
  const request: LeaveRequest = {
    id: `leave-${Date.now()}`,
    reference: `LV-${Date.now().toString().slice(-6)}`,
    email: input.email,
    type: input.type,
    start: input.start,
    end: input.end,
    chargeableDays: days,
    projectedBalance: (balance?.days ?? 0) - days,
    attachmentName: input.attachmentName,
    note: input.note,
    status: 'pending',
    approverNote: '',
    createdAt: new Date().toISOString(),
    deductionApplied: false,
  }
  state.leave.unshift(request)
  emit()
  return request
}

export function amendLeave(id: string, email: string, start: string, end: string) {
  const request = state.leave.find((item) => item.id === id && item.email === email)
  if (!request || !['pending', 'info'].includes(request.status)) return
  const days = chargeableDays(email, start, end)
  const balance = state.balances.find((item) => item.email === email && item.type === request.type)
  request.start = start
  request.end = end
  request.chargeableDays = days
  request.projectedBalance = (balance?.days ?? 0) - days
  request.status = 'pending'
  emit()
}

export function withdrawLeave(id: string, email: string) {
  const request = state.leave.find((item) => item.id === id && item.email === email)
  if (!request || !['pending', 'info'].includes(request.status)) return
  request.status = 'withdrawn'
  emit()
}

export function decideLeave(id: string, status: 'approved' | 'declined' | 'info' | 'cancelled', note: string) {
  const request = state.leave.find((item) => item.id === id)
  if (!request) return
  request.approverNote = note
  request.status = status
  const balance = state.balances.find((item) => item.email === request.email && item.type === request.type)
  if (status === 'approved' && balance && !request.deductionApplied) {
    balance.days -= request.chargeableDays
    balance.updatedAt = new Date().toISOString()
    request.deductionApplied = true
    state.events.push({
      id: `leave-event-${request.id}`,
      title: `${request.type} leave`,
      kind: 'leave',
      date: request.start,
      time: 'All day',
      venue: 'Away',
      audience: { sites: [], departments: [], shifts: [] },
      private: true,
      leaveRequestId: request.id,
      history: [{ at: new Date().toISOString(), summary: 'Added when leave was approved.' }],
      rsvps: [],
    })
  }
  if (status === 'cancelled' && balance && request.deductionApplied) {
    balance.days += request.chargeableDays
    balance.updatedAt = new Date().toISOString()
    request.deductionApplied = false
    state.events = state.events.filter((event) => event.leaveRequestId !== request.id)
  }
  emit()
}

export function reportAbsence(email: string, shiftDate: string, expectedReturn: string) {
  const profile = profileFor(email)
  const record: Absence = {
    id: `absence-${Date.now()}`,
    reference: `AB-${Date.now().toString().slice(-6)}`,
    email,
    shiftDate,
    shiftLabel: profile ? `${profile.shift} shift` : 'Shift',
    expectedReturn,
    status: 'evidence-due',
    supervisorNotified: true,
    balanceAdjusted: false,
    createdAt: new Date().toISOString(),
  }
  state.absences.unshift(record)
  emit()
  return record
}

export function uploadCertificate(id: string, email: string, name: string, data: string) {
  const record = state.absences.find((item) => item.id === id && item.email === email)
  if (!record) return
  record.certificateName = name
  record.certificateData = data
  record.status = 'submitted'
  if (!record.balanceAdjusted) {
    const balance = state.balances.find((item) => item.email === email && item.type === 'Sick')
    const days = Math.max(1, chargeableDays(email, record.shiftDate, record.expectedReturn || record.shiftDate))
    if (balance) {
      balance.days = Math.max(0, balance.days - days)
      balance.updatedAt = new Date().toISOString()
    }
    record.balanceAdjusted = true
  }
  emit()
}

export function requestClearerCopy(id: string) {
  const record = state.absences.find((item) => item.id === id)
  if (!record) return
  record.status = 'clearer-copy'
  emit()
}

export function bookSlot(email: string, slotId: string) {
  const slot = state.slots.find((item) => item.id === slotId && !item.takenBy)
  if (!slot) return
  slot.takenBy = email
  state.hr.unshift({
    id: `hr-${Date.now()}`,
    reference: `HR-${Date.now().toString().slice(-6)}`,
    email,
    kind: 'appointment',
    subject: 'HR appointment',
    detail: slot.when,
    slot: slot.when,
    owner: 'Unassigned',
    target: '2 working days',
    status: 'open',
    outcome: '',
    replies: [],
    createdAt: new Date().toISOString(),
  })
  emit()
}

export function submitHrQuery(email: string, subject: string, detail: string, kind: 'query' | 'proof') {
  const item: HrCase = {
    id: `hr-${Date.now()}`,
    reference: `HR-${Date.now().toString().slice(-6)}`,
    email,
    kind,
    subject,
    detail,
    owner: 'Unassigned',
    target: '2 working days',
    status: 'open',
    outcome: '',
    replies: [],
    createdAt: new Date().toISOString(),
  }
  state.hr.unshift(item)
  emit()
  return item
}

export function updateHr(id: string, patch: { owner?: string; target?: string; outcome?: string; reply?: string }) {
  const item = state.hr.find((entry) => entry.id === id)
  if (!item) return
  if (patch.owner) item.owner = patch.owner
  if (patch.target) item.target = patch.target
  if (patch.reply) item.replies.push({ at: new Date().toISOString(), from: 'People Services', body: patch.reply })
  if (patch.outcome) {
    item.outcome = patch.outcome
    item.status = 'closed'
  }
  emit()
}

export function saveContact(email: string, name: string, phone: string) {
  const existing = state.contacts.find((item) => item.email === email)
  if (existing) {
    existing.name = name
    existing.phone = phone
  } else {
    state.contacts.push({ email, name, phone })
  }
  emit()
}

export function downloadVault(email: string, ids: string[]) {
  const docs = state.vault.filter((item) => ids.includes(item.id) && item.email === email)
  if (docs.length !== ids.length) throw new Error('Those documents are not available on this account.')
  state.access.unshift({
    id: `log-${Date.now()}`,
    at: new Date().toISOString(),
    email,
    action: `Downloaded ${docs.length} document${docs.length === 1 ? '' : 's'}`,
    documentIds: docs.map((doc) => doc.id),
  })
  emit()
  return docs
}

export function allEvents() {
  return state.events.filter((event) => !event.ownerEmail)
}
