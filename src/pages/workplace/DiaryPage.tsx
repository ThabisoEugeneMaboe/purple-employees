import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  addReminder,
  allEvents,
  audienceLabel,
  formatWhen,
  previewPlanner,
  publishPlanner,
  rsvp,
  upcomingFor,
  useWorkplace,
  visibleEvents,
  type PlannerRow,
} from '../../data/workplace'

function DiaryPage({ email, staff = false }: { email: string; staff?: boolean }) {
  useWorkplace()
  const events = staff ? allEvents() : visibleEvents(email)
  const [mode, setMode] = useState<'list' | 'calendar'>('list')
  const [planner, setPlanner] = useState('')
  const [rows, setRows] = useState<PlannerRow[]>([])
  const [title, setTitle] = useState('')
  const [date, setDate] = useState('')
  const [time, setTime] = useState('09:00')
  const today = new Date()
  const monthLabel = today.toLocaleDateString('en-ZA', { month: 'long', year: 'numeric' })
  const daysInMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate()

  return (
    <div className="dashboard">
      <div className="page-heading">
        <span className="eyebrow">PURPLE DIARY</span>
        <h1>{staff ? 'Site planner' : 'What is happening, and when?'}</h1>
        <p>
          {staff
            ? 'Preview the yearly planner, then publish the rows that are clean.'
            : 'Your shift, training, and approved leave. Personal reminders stay on your account.'}
        </p>
      </div>

      {!staff && (
        <form
          className="stack-form"
          onSubmit={(event) => {
            event.preventDefault()
            if (title && date) addReminder(email, title, date, time)
            setTitle('')
          }}
        >
          <h2>Personal reminder</h2>
          <label>Title<input value={title} onChange={(event) => setTitle(event.target.value)} required /></label>
          <label>Date<input type="date" value={date} onChange={(event) => setDate(event.target.value)} required /></label>
          <label>Time<input value={time} onChange={(event) => setTime(event.target.value)} /></label>
          <button className="request-primary-button" type="submit">Save privately</button>
        </form>
      )}

      {staff && (
        <form
          className="stack-form"
          onSubmit={(event) => {
            event.preventDefault()
            setRows(previewPlanner(planner))
          }}
        >
          <h2>Yearly planner</h2>
          <p>One line: YYYY-MM-DD | HH:MM | Title | training | North | Operations | Night</p>
          <textarea value={planner} onChange={(event) => setPlanner(event.target.value)} rows={5} />
          <button className="request-primary-button" type="submit">Preview</button>
          {rows.length > 0 && (
            <>
              {rows.map((row) => (
                <p key={`${row.date}${row.title}`}>
                  {row.date} {row.time} {row.title} · {row.shift}
                  {row.error && <strong> · {row.error}</strong>}
                  {row.duplicate && <strong> · Duplicate, not published</strong>}
                </p>
              ))}
              <button
                className="request-primary-button"
                type="button"
                onClick={() => {
                  publishPlanner(rows)
                  setRows([])
                  setPlanner('')
                }}
              >
                Publish clean rows
              </button>
            </>
          )}
        </form>
      )}

      <div className="view-toggle">
        <button type="button" className={mode === 'list' ? 'active' : ''} onClick={() => setMode('list')}>List</button>
        <button type="button" className={mode === 'calendar' ? 'active' : ''} onClick={() => setMode('calendar')}>Calendar</button>
      </div>

      {mode === 'calendar' && (
        <div className="month-grid">
          <strong>{monthLabel}</strong>
          <div className="month-days">
            {Array.from({ length: daysInMonth }, (_, index) => {
              const day = String(index + 1).padStart(2, '0')
              const iso = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${day}`
              const marked = events.some((event) => event.date === iso)
              return <span key={day} className={marked ? 'marked' : ''}>{index + 1}</span>
            })}
          </div>
        </div>
      )}

      <div className="stack-list">
        {(staff ? events : upcomingFor(email).concat(events.filter((event) => !upcomingFor(email).includes(event)))).map((event) => {
          const mine = event.rsvps.find((item) => item.email === email)
          return (
            <article key={event.id} className="panel">
              <h2>{event.title}</h2>
              <p>{formatWhen(event.date, event.time)} · {event.venue}</p>
              {!event.private && <p>{audienceLabel(event.audience)}</p>}
              {event.private && <p>Private to you. Colleagues are not shown this entry.</p>}
              {event.history.length > 1 && <p>{event.history.at(-1)?.summary}</p>}
              {!staff && event.kind !== 'leave' && event.kind !== 'reminder' && (
                <RsvpForm
                  attending={mine?.response === 'attending'}
                  onSave={(response, reason) => rsvp(event.id, email, response, reason)}
                />
              )}
              {event.linkedNoticeId && <Link to={`/notices/${event.linkedNoticeId}`}>Open the linked notice</Link>}
            </article>
          )
        })}
      </div>
    </div>
  )
}

function RsvpForm({
  attending,
  onSave,
}: {
  attending: boolean
  onSave: (response: 'attending' | 'unavailable', reason?: string) => void
}) {
  const [reason, setReason] = useState('')
  return (
    <div className="inline-actions">
      <button type="button" className="request-primary-button" onClick={() => onSave('attending')}>
        {attending ? 'Attending' : "I'll attend"}
      </button>
      <input value={reason} onChange={(event) => setReason(event.target.value)} placeholder="Private reason if you cannot attend" />
      <button type="button" className="request-secondary-button" onClick={() => onSave('unavailable', reason)}>
        I can't attend
      </button>
    </div>
  )
}

export default DiaryPage
