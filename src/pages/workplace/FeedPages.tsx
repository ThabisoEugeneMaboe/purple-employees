import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  acknowledgeNotice,
  allNews,
  archivedNotices,
  commentOnNews,
  currentNoticeBody,
  moderateNews,
  noticeById,
  openNotice,
  publishNotice,
  reactToNews,
  reviseNotice,
  saveNews,
  useWorkplace,
  visibleNews,
  visibleNotices,
  type Audience,
  type ShiftName,
} from '../../data/workplace'

function NoticesPage({ email, staff = false }: { email: string; staff?: boolean }) {
  useWorkplace()
  const notices = staff ? archivedNotices().concat() : visibleNotices(email)
  const live = staff ? [] : notices
  const archive = staff ? archivedNotices() : []
  const shown = staff ? archive : live
  return (
    <div className="dashboard">
      <div className="page-heading">
        <span className="eyebrow">NOTICE BOARD</span>
        <h1>{staff ? 'Archived notices' : 'What needs your attention?'}</h1>
        <p>Urgent items stay pinned. An acknowledgement is stored with the version you opened.</p>
      </div>
      <div className="stack-list">
        {(staff ? shown : visibleNotices(email)).map((notice) => (
          <article key={notice.id} className="panel">
            {notice.pinned && <span className="pin">Pinned</span>}
            <h2>{notice.subject}</h2>
            <p>{currentNoticeBody(notice)}</p>
            <Link to={staff ? `/people/notices/${notice.id}` : `/notices/${notice.id}`}>Open</Link>
          </article>
        ))}
        {!staff && visibleNotices(email).length === 0 && <p>No notices are published for your shift.</p>}
      </div>
    </div>
  )
}

function NoticeDetailPage({ email, staff = false }: { email: string; staff?: boolean }) {
  useWorkplace()
  const { id } = useParams()
  const notice = id ? noticeById(id) : undefined
  const [body, setBody] = useState('')
  const [time, setTime] = useState('19:45')
  useEffect(() => {
    if (id && !staff) openNotice(id, email)
  }, [id, email, staff])
  if (!notice || (!staff && !visibleNotices(email).some((item) => item.id === notice.id))) {
    return <div className="dashboard"><p>This notice is not for your shift.</p></div>
  }
  const delivery = notice.deliveries.find((item) => item.email === email)
  return (
    <div className="dashboard">
      <div className="page-heading">
        <span className="eyebrow">VERSION {notice.versions.at(-1)?.version}</span>
        <h1>{notice.subject}</h1>
        <p>{currentNoticeBody(notice)}</p>
      </div>
      <div className="panel">
        {notice.attachmentName && <p>Attachment: {notice.attachmentName}</p>}
        <h2>Earlier versions stay on record</h2>
        {notice.versions.map((version) => (
          <p key={version.version}>Version {version.version}: {version.body}</p>
        ))}
        {!staff && notice.requiresAck && !delivery?.acknowledgedAt && (
          <button className="request-primary-button" type="button" onClick={() => acknowledgeNotice(notice.id, email)}>
            I acknowledge receipt
          </button>
        )}
        {delivery?.acknowledgedAt && <p>Acknowledged. Reminders for this version have stopped.</p>}
        {staff && (
          <form
            className="stack-form"
            onSubmit={(event) => {
              event.preventDefault()
              reviseNotice(notice.id, body, time)
              setBody('')
            }}
          >
            <h2>Publish a revision</h2>
            <textarea value={body} onChange={(event) => setBody(event.target.value)} required />
            <label>Linked diary time<input value={time} onChange={(event) => setTime(event.target.value)} /></label>
            <button className="request-primary-button" type="submit">Publish the revision</button>
          </form>
        )}
      </div>
    </div>
  )
}

function PublishNoticePage() {
  useWorkplace()
  const [subject, setSubject] = useState('')
  const [body, setBody] = useState('')
  const [shift, setShift] = useState<ShiftName>('Night')
  const [priority, setPriority] = useState<'normal' | 'urgent'>('urgent')
  const [requiresAck, setRequiresAck] = useState(true)
  const audience: Audience = { sites: ['North'], departments: ['Operations'], shifts: [shift] }
  return (
    <form
      className="dashboard stack-form"
      onSubmit={(event) => {
        event.preventDefault()
        const today = new Date()
        const deadline = today.toISOString().slice(0, 10)
        today.setDate(today.getDate() + 14)
        publishNotice({
          subject,
          body,
          audience,
          priority,
          requiresAck,
          deadline,
          expiresAt: today.toISOString().slice(0, 10),
        })
        setSubject('')
        setBody('')
      }}
    >
      <div className="page-heading">
        <span className="eyebrow">NOTICE BOARD</span>
        <h1>Publish an official notice</h1>
      </div>
      <label>Subject<input value={subject} onChange={(event) => setSubject(event.target.value)} required /></label>
      <label>Message<textarea value={body} onChange={(event) => setBody(event.target.value)} required /></label>
      <label>Shift
        <select value={shift} onChange={(event) => setShift(event.target.value as ShiftName)}>
          <option>Night</option>
          <option>Day</option>
          <option>Late</option>
        </select>
      </label>
      <label>Priority
        <select value={priority} onChange={(event) => setPriority(event.target.value as 'normal' | 'urgent')}>
          <option value="urgent">Urgent</option>
          <option value="normal">Normal</option>
        </select>
      </label>
      <label className="consent-option">
        <input type="checkbox" checked={requiresAck} onChange={(event) => setRequiresAck(event.target.checked)} />
        <span>Acknowledgement required</span>
      </label>
      <button className="request-primary-button" type="submit">Publish</button>
    </form>
  )
}

function NewsPage({ email, staff = false }: { email: string; staff?: boolean }) {
  useWorkplace()
  const items = staff ? allNews() : visibleNews(email)
  const [topic, setTopic] = useState('All')
  const [comment, setComment] = useState('')
  const [draft, setDraft] = useState({ title: '', body: '', topic: 'Update', personal: false, permissionGranted: false, reactionsEnabled: true, commentsEnabled: false })
  const [message, setMessage] = useState('')
  const topics = ['All', ...new Set(items.map((item) => item.topic))]
  const shown = items.filter((item) => topic === 'All' || item.topic === topic)
  return (
    <div className="dashboard">
      <div className="page-heading">
        <span className="eyebrow">NEWS FEED</span>
        <h1>What is happening at work?</h1>
      </div>
      <label>Topic
        <select value={topic} onChange={(event) => setTopic(event.target.value)}>
          {topics.map((item) => <option key={item}>{item}</option>)}
        </select>
      </label>
      {staff && (
        <form
          className="stack-form"
          onSubmit={(event) => {
            event.preventDefault()
            try {
              saveNews({
                ...draft,
                site: 'North',
                status: 'published',
                publishedAt: new Date().toISOString(),
                commentsClosed: false,
              })
              setMessage('Published.')
            } catch (error) {
              setMessage(error instanceof Error ? error.message : 'Could not save.')
            }
          }}
        >
          <h2>New update</h2>
          <input placeholder="Title" value={draft.title} onChange={(event) => setDraft({ ...draft, title: event.target.value })} required />
          <textarea placeholder="Update" value={draft.body} onChange={(event) => setDraft({ ...draft, body: event.target.value })} required />
          <label className="consent-option">
            <input type="checkbox" checked={draft.personal} onChange={(event) => setDraft({ ...draft, personal: event.target.checked })} />
            <span>This names a person or uses a photograph</span>
          </label>
          <label className="consent-option">
            <input type="checkbox" checked={draft.permissionGranted} onChange={(event) => setDraft({ ...draft, permissionGranted: event.target.checked })} />
            <span>Permission to share has been captured</span>
          </label>
          <label className="consent-option">
            <input type="checkbox" checked={draft.reactionsEnabled} onChange={(event) => setDraft({ ...draft, reactionsEnabled: event.target.checked })} />
            <span>Allow reactions</span>
          </label>
          <label className="consent-option">
            <input type="checkbox" checked={draft.commentsEnabled} onChange={(event) => setDraft({ ...draft, commentsEnabled: event.target.checked })} />
            <span>Allow comments</span>
          </label>
          <button className="request-primary-button" type="submit">Publish</button>
          {message && <p>{message}</p>}
        </form>
      )}
      <div className="stack-list">
        {shown.map((item) => (
          <article key={item.id} className="panel">
            <h2>{item.title}</h2>
            <p>{item.body}</p>
            <p>{item.topic} · {item.site}</p>
            {item.reactionsEnabled && !staff && (
              <button type="button" className="request-secondary-button" onClick={() => reactToNews(item.id, email, 'Appreciate')}>
                Appreciate · {item.reactions.length}
              </button>
            )}
            {item.commentsEnabled && !item.commentsClosed && !staff && (
              <form
                className="inline-actions"
                onSubmit={(event) => {
                  event.preventDefault()
                  commentOnNews(item.id, email, comment)
                  setComment('')
                }}
              >
                <input value={comment} onChange={(event) => setComment(event.target.value)} placeholder="Comment" />
                <button className="request-secondary-button" type="submit">Comment</button>
              </form>
            )}
            {item.comments.filter((entry) => !entry.removed).map((entry) => (
              <p key={entry.id}>
                {entry.body} {entry.reported ? '· reported' : ''}
                {staff && (
                  <button type="button" onClick={() => moderateNews(item.id, 'remove', entry.id)}>Remove</button>
                )}
              </p>
            ))}
            {staff && item.commentsEnabled && (
              <button type="button" onClick={() => moderateNews(item.id, 'close')}>Close comments</button>
            )}
          </article>
        ))}
      </div>
    </div>
  )
}

export { NoticeDetailPage, NoticesPage, NewsPage, PublishNoticePage }
