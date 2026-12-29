import { Fragment, useEffect, useLayoutEffect, useRef } from 'react'
import { isUnread, loadOlder, markRead, sendLetter, setDraft, useLetters } from '../stores/letters'
import { useSession } from '../stores/session'
import { uz } from '../texts/uz'
import { Dialog } from './Dialog'
import { ErrorText } from './ErrorText'
import { SendIcon } from './icons'
import { useTask } from './useTask'

const MAX = 1000
/** Chegaraga shuncha belgi qolganda hisob ko'rinadi. */
const COUNT_FROM = MAX - 100
const two = (n: number) => String(n).padStart(2, '0')

const time = (d: Date) => `${two(d.getHours())}:${two(d.getMinutes())}`

function dayLabel(d: Date): string {
  const today = new Date()
  const yesterday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1)
  if (d.toDateString() === today.toDateString()) return uz.letters.today
  if (d.toDateString() === yesterday.toDateString()) return uz.letters.yesterday
  return `${two(d.getDate())}.${two(d.getMonth() + 1)}.${d.getFullYear()}`
}

function Composer() {
  const draft = useLetters((s) => s.draft)
  const sending = useTask()
  const field = useRef<HTMLTextAreaElement>(null)
  const empty = draft.trim() === ''

  // Maydon matn bilan birga o'sadi, chegarasi CSS'da.
  useLayoutEffect(() => {
    const el = field.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${el.scrollHeight + 4}px`
  }, [draft])

  const send = () => {
    if (!empty) void sending.run(sendLetter)
  }
  return (
    <form
      className="composer"
      // Ketma-ket yozish uchun klaviatura ochiq qoladi.
      data-keep-focus
      onSubmit={(e) => {
        e.preventDefault()
        send()
      }}
    >
      <ErrorText error={sending.error} />
      {draft.length >= COUNT_FROM && <span className="count">{draft.length}/{MAX}</span>}
      <div className="field">
        <textarea
          ref={field}
          rows={1}
          maxLength={MAX}
          aria-label={uz.letters.write}
          placeholder={uz.letters.placeholder}
          enterKeyHint="enter"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            // Kompyuterda Enter yuboradi, Shift+Enter yangi qator. Telefonda Enter doim yangi qator.
            if (e.key !== 'Enter' || e.shiftKey || e.nativeEvent.isComposing || !matchMedia('(pointer: fine)').matches) return
            e.preventDefault()
            send()
          }}
        />
      </div>
      <button
        type="submit"
        className="main send"
        aria-label={uz.letters.send}
        disabled={sending.busy || empty}
        // Tugma fokusni olib qo'ysa, klaviatura yopilib ketadi.
        onMouseDown={(e) => e.preventDefault()}
      >
        <SendIcon />
      </button>
    </form>
  )
}

export function LettersDialog({ onClose }: { onClose: () => void }) {
  const { letters, loaded, hasOlder, pending } = useLetters()
  const userId = useSession((s) => s.userId)
  const older = useTask()

  const unreadKey = letters.filter(isUnread).map((l) => l.id).join()
  useEffect(() => {
    if (unreadKey) void markRead(unreadKey.split(','))
  }, [unreadKey])

  return (
    <Dialog title={uz.letters.title} className="letters" closeButton onClose={onClose}>
      {/* Yangisi birinchi va ro'yxat pastdan tepaga chiziladi: oyna doim oxirgi xatda ochiladi. */}
      <ul className="letter-list">
        {pending !== null && (
          <li className="letter mine pending">
            <p>{pending}</p>
            <small>{uz.letters.sending}</small>
          </li>
        )}
        {letters.length === 0 && pending === null && (
          <li className="letters-empty">{loaded ? uz.letters.none : uz.common.loading}</li>
        )}
        {letters.map((letter, i) => {
          const mine = letter.authorId === userId
          const date = new Date(letter.createdAt)
          const previous = letters[i + 1]
          const day = dayLabel(date)
          return (
            <Fragment key={letter.id}>
              <li className={mine ? 'letter mine' : 'letter'}>
                <p>{letter.body}</p>
                <small>{time(date)}{mine && ` · ${letter.readAt ? uz.letters.read : uz.letters.sent}`}</small>
              </li>
              {(!previous || dayLabel(new Date(previous.createdAt)) !== day) && <li className="letter-day">{day}</li>}
            </Fragment>
          )
        })}
        {hasOlder && (
          <li className="letters-older">
            <button type="button" disabled={older.busy} onClick={() => older.run(loadOlder)}>{uz.letters.older}</button>
          </li>
        )}
      </ul>
      <Composer />
    </Dialog>
  )
}
