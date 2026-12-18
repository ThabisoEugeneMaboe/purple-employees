import {
  Bell,
  CalendarDays,
  CalendarOff,
  LifeBuoy,
  Megaphone,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { firstName } from '../../auth/session'
import {
  formatWhen,
  nextShift,
  outstandingNotices,
  profileFor,
  upcomingFor,
  useWorkplace,
} from '../../data/workplace'

function EmployeeHomePage({ email, displayName }: { email: string; displayName: string }) {
  useWorkplace()
  const profile = profileFor(email)
  const shift = nextShift(email)
  const upcoming = upcomingFor(email)[0]
  const outstanding = outstandingNotices(email)

  return (
    <div className="dashboard employee-home">
      <div className="page-heading">
        <span className="eyebrow">YOUR WORKDAY</span>
        <h1>Hello, {firstName(displayName)}.</h1>
        <p>
          {profile
            ? `${profile.shift} shift · ${profile.site} site · ${profile.department}`
            : 'Plan the shift, read notices, and ask for support from one login.'}
        </p>
      </div>

      <div className="quick-actions">
        <Link to="/leave" className="quick-action">
          <CalendarOff size={22} />
          Apply for leave
        </Link>
        <Link to="/absence" className="quick-action">
          <CalendarDays size={22} />
          Report absence
        </Link>
        <Link to="/notices" className="quick-action">
          <Megaphone size={22} />
          View notices
          {outstanding.length > 0 && <span className="quick-count">{outstanding.length}</span>}
        </Link>
        <Link to="/wellness" className="quick-action">
          <LifeBuoy size={22} />
          Get support
        </Link>
      </div>

      <section className="lower-grid">
        <div className="panel">
          <div className="panel-heading">
            <div>
              <h2>Next shift</h2>
              <p>Your roster, then the next training or event.</p>
            </div>
          </div>
          {shift && (
            <p className="home-fact">
              <strong>{formatWhen(shift.date)} · {shift.hours}</strong>
              <span>{shift.label}</span>
            </p>
          )}
          {upcoming && (
            <p className="home-fact">
              <strong>{upcoming.title}</strong>
              <span>{formatWhen(upcoming.date, upcoming.time)} · {upcoming.venue}</span>
            </p>
          )}
          <Link to="/diary" className="panel-link">Open Diary</Link>
        </div>

        <div className="panel">
          <div className="panel-heading">
            <div>
              <h2>Needs you</h2>
              <p>Acknowledgements still outstanding.</p>
            </div>
            <span className="panel-icon"><Bell size={18} /></span>
          </div>
          {outstanding.length === 0 && <p>Nothing is waiting for your acknowledgement.</p>}
          {outstanding.map((notice) => (
            <Link key={notice.id} to={`/notices/${notice.id}`} className="home-fact home-link">
              <strong>{notice.subject}</strong>
              <span>Reminder stays until you acknowledge version {notice.versions.at(-1)?.version}.</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="module-links">
        <Link to="/diary">Diary</Link>
        <Link to="/news">News</Link>
        <Link to="/notices">Notice board</Link>
        <Link to="/leave">Leave</Link>
        <Link to="/hr">HR services</Link>
        <Link to="/vault">Vault</Link>
        <Link to="/wellness">Wellness</Link>
        <Link to="/follow-ups">My follow-ups</Link>
      </section>
    </div>
  )
}

export default EmployeeHomePage
