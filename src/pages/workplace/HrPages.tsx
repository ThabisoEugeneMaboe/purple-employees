import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  absencesFor,
  allAbsences,
  allHr,
  allLeave,
  balancesFor,
  bookSlot,
  chargeableDays,
  contactFor,
  decideLeave,
  downloadVault,
  formatWhen,
  hrFor,
  leaveFor,
  nextWorkdayAfter,
  openSlots,
  reportAbsence,
  requestClearerCopy,
  saveContact,
  submitHrQuery,
  submitLeave,
  updateHr,
  uploadCertificate,
  useWorkplace,
  vaultFor,
  withdrawLeave,
  type LeaveType,
} from '../../data/workplace'

function monthDays(anchor: Date) {
  const year = anchor.getFullYear()
  const month = anchor.getMonth()
  const count = new Date(year, month + 1, 0).getDate()
  return Array.from({ length: count }, (_, index) => {
    const day = String(index + 1).padStart(2, '0')
    return `${year}-${String(month + 1).padStart(2, '0')}-${day}`
  })
}

function LeavePage({ email, staff = false }: { email: string; staff?: boolean }) {
  useWorkplace()
  const balances = balancesFor(email)
  const mine = leaveFor(email)
  const queue = allLeave()
  const [type, setType] = useState<LeaveType>('Annual')
  const [start, setStart] = useState('')
  const [end, setEnd] = useState('')
  const [note, setNote] = useState('')
  const [file, setFile] = useState('')
  const [message, setMessage] = useState('')
  const [cursor] = useState(() => new Date())
  const days = useMemo(() => monthDays(cursor), [cursor])
  const balance = balances.find((item) => item.type === type)
  const chargeable = start && end ? chargeableDays(email, start, end) : 0
  const nextShift = end ? nextWorkdayAfter(email, end) : ''

  function pick(date: string) {
    if (!start || (start && end)) {
      setStart(date)
      setEnd('')
      return
    }
    if (date < start) {
      setEnd(start)
      setStart(date)
      return
    }
    setEnd(date)
  }

  return (
    <div className="dashboard">
      <div className="page-heading">
        <span className="eyebrow">PURPLE HR</span>
        <h1>{staff ? 'Leave approvals' : 'Apply for leave'}</h1>
        <p>The calendar is inside PURPLE. A separate booking account is not required.</p>
      </div>
      {!staff && (
        <>
          <div className="balance-row">
            {balances.map((item) => (
              <button key={item.type} type="button" className={type === item.type ? 'active' : ''} onClick={() => setType(item.type)}>
                <strong>{item.days}</strong>
                <span>{item.type}</span>
                <small>Updated {formatWhen(item.updatedAt.slice(0, 10))}</small>
              </button>
            ))}
          </div>
          <p>{mine.filter((item) => item.status === 'pending').length} pending request{mine.filter((item) => item.status === 'pending').length === 1 ? '' : 's'}.</p>
          <div className="month-days pick-days">
            {days.map((date) => (
              <button
                key={date}
                type="button"
                className={date === start || date === end || (start && end && date > start && date < end) ? 'marked' : ''}
                onClick={() => pick(date)}
              >
                {Number(date.slice(-2))}
              </button>
            ))}
          </div>
          <form
            className="stack-form"
            onSubmit={(event) => {
              event.preventDefault()
              try {
                const request = submitLeave({ email, type, start, end, note, attachmentName: file || undefined })
                setMessage(`${request.reference} is with your approver.`)
              } catch (error) {
                setMessage(error instanceof Error ? error.message : 'Could not submit.')
              }
            }}
          >
            <p>Chargeable days: {chargeable}. Projected {type.toLowerCase()} balance: {(balance?.days ?? 0) - chargeable}. Next rostered shift: {nextShift ? formatWhen(nextShift) : '—'}</p>
            <label>Note<input value={note} onChange={(event) => setNote(event.target.value)} /></label>
            <label>Supporting document name<input value={file} onChange={(event) => setFile(event.target.value)} placeholder="Only when the leave type needs one" /></label>
            <button className="request-primary-button" type="submit" disabled={!start || !end}>Submit</button>
            {message && <p>{message}</p>}
          </form>
          {mine.map((item) => (
            <article key={item.id} className="panel">
              <h2>{item.reference} · {item.type}</h2>
              <p>{formatWhen(item.start)} to {formatWhen(item.end)} · {item.status}</p>
              {item.approverNote && <p>{item.approverNote}</p>}
              {['pending', 'info'].includes(item.status) && (
                <button type="button" className="request-secondary-button" onClick={() => withdrawLeave(item.id, email)}>Withdraw</button>
              )}
            </article>
          ))}
        </>
      )}
      {staff && queue.map((item) => (
        <article key={item.id} className="panel">
          <h2>{item.reference} · {item.type} · {item.status}</h2>
          <p>{item.email} · {formatWhen(item.start)} to {formatWhen(item.end)} · {item.chargeableDays} days</p>
          <div className="inline-actions">
            <button type="button" className="request-primary-button" onClick={() => decideLeave(item.id, 'approved', 'Approved. Diary updated once.')}>Approve</button>
            <button type="button" onClick={() => decideLeave(item.id, 'declined', 'Declined. The dates clash with coverage.')}>Decline</button>
            <button type="button" onClick={() => decideLeave(item.id, 'info', 'Please add the supporting document.')}>Request information</button>
            <button type="button" onClick={() => decideLeave(item.id, 'cancelled', 'Cancellation reviewed. The deduction was reversed.')}>Cancel approved leave</button>
          </div>
        </article>
      ))}
    </div>
  )
}

function AbsencePage({ email }: { email: string }) {
  useWorkplace()
  const records = absencesFor(email)
  const [shiftDate, setShiftDate] = useState(() => new Date().toISOString().slice(0, 10))
  const [expectedReturn, setExpectedReturn] = useState('')
  const [message, setMessage] = useState('')
  return (
    <div className="dashboard">
      <div className="page-heading">
        <span className="eyebrow">BEFORE THE SHIFT</span>
        <h1>I cannot report for duty</h1>
        <p>Receipt is confirmed immediately. Your supervisor sees the dates and status, not a medical document.</p>
      </div>
      <form
        className="stack-form"
        onSubmit={(event) => {
          event.preventDefault()
          const record = reportAbsence(email, shiftDate, expectedReturn)
          setMessage(`${record.reference} is open. Upload the certificate on the same record after your appointment.`)
        }}
      >
        <label>Affected shift<input type="date" value={shiftDate} onChange={(event) => setShiftDate(event.target.value)} required /></label>
        <label>Expected return<input type="date" value={expectedReturn} onChange={(event) => setExpectedReturn(event.target.value)} /></label>
        <button className="request-primary-button" type="submit">Confirm I cannot report</button>
        {message && <p>{message}</p>}
      </form>
      {records.map((record) => (
        <article key={record.id} className="panel">
          <h2>{record.reference}</h2>
          <p>{record.shiftLabel} · {formatWhen(record.shiftDate)} · {record.status}</p>
          <CertificateUpload recordId={record.id} email={email} />
          {record.certificateName && <p>Filed: {record.certificateName}. Sick leave was adjusted once.</p>}
        </article>
      ))}
    </div>
  )
}

function CertificateUpload({ recordId, email }: { recordId: string; email: string }) {
  const [name, setName] = useState('')
  const [preview, setPreview] = useState('')
  const [failOnce, setFailOnce] = useState(true)
  const [error, setError] = useState('')
  return (
    <form
      className="stack-form"
      onSubmit={(event) => {
        event.preventDefault()
        if (failOnce) {
          setFailOnce(false)
          setError('The connection dropped. The record is unchanged. Retry the upload.')
          return
        }
        uploadCertificate(recordId, email, name || 'certificate.jpg', preview || 'demo-certificate')
        setError('')
      }}
    >
      <label>Certificate
        <input
          type="file"
          accept="image/*,.pdf"
          onChange={(event) => {
            const file = event.target.files?.[0]
            if (!file) return
            setName(file.name)
            const reader = new FileReader()
            reader.onload = () => setPreview(String(reader.result))
            reader.readAsDataURL(file)
          }}
        />
      </label>
      {preview.startsWith('data:image') && <img src={preview} alt="Certificate preview" className="cert-preview" />}
      {preview && !preview.startsWith('data:image') && <p>Preview ready: {name}</p>}
      {error && <p className="form-error">{error}</p>}
      <button className="request-primary-button" type="submit">Submit certificate</button>
    </form>
  )
}

function AbsenceReviewPage() {
  useWorkplace()
  const records = allAbsences()
  return (
    <div className="dashboard">
      <div className="page-heading">
        <span className="eyebrow">DESIGNATED REVIEWERS</span>
        <h1>Medical certificates</h1>
        <p>Only the employee and designated reviewers can open the file.</p>
      </div>
      {records.map((record) => (
        <article key={record.id} className="panel">
          <h2>{record.reference} · {record.status}</h2>
          <p>{record.email} · {formatWhen(record.shiftDate)} · return {record.expectedReturn || 'not given'}</p>
          {record.certificateData?.startsWith('data:image') && <img src={record.certificateData} alt="Submitted certificate" className="cert-preview" />}
          {record.certificateName && <p>{record.certificateName}</p>}
          <button type="button" onClick={() => requestClearerCopy(record.id)}>Request a clearer copy</button>
        </article>
      ))}
    </div>
  )
}

function HrPage({ email, staff = false }: { email: string; staff?: boolean }) {
  useWorkplace()
  const mine = hrFor(email)
  const queue = allHr()
  const slots = openSlots()
  const contact = contactFor(email)
  const [name, setName] = useState(contact?.name ?? '')
  const [phone, setPhone] = useState(contact?.phone ?? '')
  const [subject, setSubject] = useState('')
  const [detail, setDetail] = useState('')
  return (
    <div className="dashboard">
      <div className="page-heading">
        <span className="eyebrow">HR SERVICES</span>
        <h1>{staff ? 'HR queue' : 'Book, ask, and track'}</h1>
      </div>
      {!staff && (
        <>
          <div className="stack-list">
            {slots.map((slot) => (
              <button key={slot.id} type="button" className="panel home-link" onClick={() => bookSlot(email, slot.id)}>
                Book {slot.when}
              </button>
            ))}
          </div>
          <form className="stack-form" onSubmit={(event) => { event.preventDefault(); submitHrQuery(email, subject, detail, 'query') }}>
            <h2>Ask HR</h2>
            <input value={subject} onChange={(event) => setSubject(event.target.value)} placeholder="Subject" required />
            <textarea value={detail} onChange={(event) => setDetail(event.target.value)} required />
            <button className="request-primary-button" type="submit">Send query</button>
          </form>
          <button type="button" className="request-secondary-button" onClick={() => submitHrQuery(email, 'Proof of employment', 'Please issue a letter.', 'proof')}>
            Request proof of employment
          </button>
          <form className="stack-form" onSubmit={(event) => { event.preventDefault(); saveContact(email, name, phone) }}>
            <h2>Emergency contact</h2>
            <input value={name} onChange={(event) => setName(event.target.value)} required />
            <input value={phone} onChange={(event) => setPhone(event.target.value)} required />
            <button className="request-primary-button" type="submit">Save contact</button>
          </form>
        </>
      )}
      {(staff ? queue : mine).map((item) => (
        <article key={item.id} className="panel">
          <h2>{item.reference} · {item.subject}</h2>
          <p>{item.detail} · {item.status} · owner {item.owner} · target {item.target}</p>
          {item.replies.map((reply) => <p key={reply.at}>{reply.body}</p>)}
          {item.outcome && <p>Outcome: {item.outcome}</p>}
          {staff && item.status === 'open' && (
            <button type="button" onClick={() => updateHr(item.id, { owner: 'People Services', reply: 'We have this request.', outcome: 'Closed with the letter prepared.' })}>
              Assign, reply, and close
            </button>
          )}
        </article>
      ))}
    </div>
  )
}

function VaultPage({ email }: { email: string }) {
  useWorkplace()
  const docs = vaultFor(email)
  const [category, setCategory] = useState('All')
  const [from, setFrom] = useState('')
  const [selected, setSelected] = useState<string[]>([])
  const [message, setMessage] = useState('')
  const shown = docs.filter((doc) => (category === 'All' || doc.category === category) && (!from || doc.date >= from))
  return (
    <div className="dashboard">
      <div className="page-heading">
        <span className="eyebrow">PURPLE VAULT</span>
        <h1>Your documents</h1>
        <p>Payslips, IRP5 certificates, contracts, and training records. Medical evidence and Wellness files are not in this folder.</p>
      </div>
      <div className="inline-actions">
        <select value={category} onChange={(event) => setCategory(event.target.value)}>
          {['All', 'Payslip', 'IRP5', 'Contract', 'Training'].map((item) => <option key={item}>{item}</option>)}
        </select>
        <input type="date" value={from} onChange={(event) => setFrom(event.target.value)} />
      </div>
      {shown.map((doc) => (
        <label key={doc.id} className="panel vault-row">
          <input
            type="checkbox"
            checked={selected.includes(doc.id)}
            onChange={(event) => {
              setSelected((current) => event.target.checked ? [...current, doc.id].slice(-3) : current.filter((id) => id !== doc.id))
            }}
          />
          <span><strong>{doc.title}</strong> · {doc.category} · {formatWhen(doc.date)}</span>
        </label>
      ))}
      <button
        type="button"
        className="request-primary-button"
        onClick={() => {
          try {
            const files = downloadVault(email, selected)
            const blob = new Blob([files.map((file) => `${file.title}\n${file.body}`).join('\n\n')], { type: 'text/plain' })
            const url = URL.createObjectURL(blob)
            const link = document.createElement('a')
            link.href = url
            link.download = files.length === 3 ? 'three-payslips.txt' : 'vault-documents.txt'
            link.click()
            URL.revokeObjectURL(url)
            setMessage(`Downloaded ${files.length} document${files.length === 1 ? '' : 's'} together. The access check passed.`)
          } catch (error) {
            setMessage(error instanceof Error ? error.message : 'Download refused.')
          }
        }}
      >
        Download selected together
      </button>
      {message && <p>{message}</p>}
      <p><Link to="/wellness">Wellness records stay in Get support</Link></p>
    </div>
  )
}

export { AbsencePage, AbsenceReviewPage, HrPage, LeavePage, VaultPage }
