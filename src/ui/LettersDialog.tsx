import { useEffect, useRef } from 'react'
import { isUnread, loadOlder, markRead, sendLetter, setDraft, useLetters } from '../stores/letters'
import { useSession } from '../stores/session'
import { uz } from '../texts/uz'
import { Dialog } from './Dialog'
import { ErrorText } from './ErrorText'
import { useTask } from './useTask'

const MAX = 1000
const two = (n: number) => String(n).padStart(2, '0')

function when(iso: string): string {
  const d = new Date(iso)
  return `${two(d.getDate())}.${two(d.getMonth() + 1)}.${d.getFullYear()}, ${two(d.getHours())}:${two(d.getMinutes())}`
}

export function LettersDialog({ onClose }: { onClose: () => void }) {
  const { letters, loaded, hasOlder, draft } = useLetters()
  const partner = useSession((s) => s.partner?.name ?? '')
  const userId = useSession((s) => s.userId)
  /** Oyna ochiq turganda "yangi" belgisi darhol yo'qolib qolmasin. */
  const fresh = useRef(new Set<string>())
  const sending = useTask()
  const older = useTask()

  const unread = letters.filter(isUnread).map((l) => l.id)
  unread.forEach((id) => fresh.current.add(id))
  const unreadKey = unread.join()
  useEffect(() => {
    if (unreadKey) void markRead(unreadKey.split(','))
  }, [unreadKey])

  return (
    <Dialog title={uz.letters.title} className="letters" onClose={onClose}>
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault()
          void sending.run(sendLetter)
        }}
      >
        <label className="field">
          {uz.letters.write}
          <textarea required rows={3} maxLength={MAX} value={draft} onChange={(e) => setDraft(e.target.value)} />
        </label>
        <ErrorText error={sending.error} />
        <div className="row spread">
          <span className="hint">{draft.length}/{MAX}</span>
          <div className="row">
            <button type="button" onClick={onClose}>{uz.common.close}</button>
            <button type="submit" className="main" disabled={sending.busy || draft.trim() === ''}>
              {sending.busy ? uz.common.wait : uz.letters.send}
            </button>
          </div>
        </div>
      </form>
      {letters.length === 0 && <p className="hint">{loaded ? uz.letters.none : uz.common.loading}</p>}
      <ul className="letter-list">
        {letters.map((letter) => {
          const mine = letter.authorId === userId
          return (
            <li key={letter.id} className={mine ? 'letter mine' : 'letter'}>
              <p className="letter-head">
                <b>{mine ? uz.letters.me : partner}</b> {when(letter.createdAt)}
                {mine && ` · ${letter.readAt ? uz.letters.read : uz.letters.sent}`}
                {!mine && fresh.current.has(letter.id) && <span className="new">{uz.letters.fresh}</span>}
              </p>
              <p className="letter-body">{letter.body}</p>
            </li>
          )
        })}
      </ul>
      {hasOlder && (
        <button type="button" disabled={older.busy} onClick={() => older.run(loadOlder)}>{uz.letters.older}</button>
      )}
    </Dialog>
  )
}
