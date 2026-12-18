import { Link } from 'react-router-dom'
import {
  absenceOps,
  colleagueAvailability,
  employees,
  outstandingNotices,
  profileFor,
  useWorkplace,
} from '../../data/workplace'

function PeopleHome() {
  return (
    <div className="dashboard">
      <div className="page-heading">
        <span className="eyebrow">PEOPLE SERVICES</span>
        <h1>Diary, news, notices, and HR</h1>
        <p>Wellness case notes are not in this workspace.</p>
      </div>
      <section className="module-links">
        <Link to="/people/diary">Planner</Link>
        <Link to="/people/news">News</Link>
        <Link to="/people/notices/new">Publish a notice</Link>
        <Link to="/people/notices/notice-bus">Revise the bus notice</Link>
        <Link to="/people/leave">Leave approvals</Link>
        <Link to="/people/absences">Certificates</Link>
        <Link to="/people/hr">HR queue</Link>
      </section>
    </div>
  )
}

function SupervisorPage() {
  useWorkplace()
  const absences = absenceOps()
  const away = colleagueAvailability('')
  const team = employees.filter((person) => person.site === 'North')
  function exportAcks() {
    const lines = ['employee,notice,version,acknowledged']
    team.forEach((person) => {
      outstandingNotices(person.email).forEach((notice) => {
        lines.push(`${person.name},${notice.subject},${notice.versions.at(-1)?.version ?? ''},outstanding`)
      })
    })
    const blob = new Blob([lines.join('\n')], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'team-acknowledgements.csv'
    link.click()
    URL.revokeObjectURL(url)
  }
  return (
    <div className="dashboard">
      <div className="page-heading">
        <span className="eyebrow">YOUR TEAM</span>
        <h1>Operations, not medical files</h1>
        <p>You see dates and status. Certificates stay with the employee and designated reviewers.</p>
      </div>
      <button type="button" className="request-primary-button" onClick={exportAcks}>Export outstanding acknowledgements</button>
      <h2>Availability</h2>
      {away.length === 0 && <p>No approved leave is on the team diary.</p>}
      {away.map((item) => (
        <p key={`${item.email}${item.date}`}>{item.name} · Unavailable · {item.date} to {item.end}</p>
      ))}
      <h2>Absences</h2>
      {absences.map((record) => (
        <article key={record.id} className="panel">
          <h2>{profileFor(record.email)?.name} · {record.reference}</h2>
          <p>{record.shiftLabel} · {record.shiftDate} · return {record.expectedReturn || 'not given'} · {record.status}</p>
          <p>{record.supervisorNotified ? 'Supervisor notified.' : ''}</p>
        </article>
      ))}
    </div>
  )
}

export { PeopleHome, SupervisorPage }
