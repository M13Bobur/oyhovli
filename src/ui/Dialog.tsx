import { useLayoutEffect, useRef, type ReactNode } from 'react'
import { uz } from '../texts/uz'
import { CloseIcon } from './icons'

/** Ekran shuncha pikseldan ko'p qisqarsa, klaviatura ochilgan. */
const KEYBOARD_MIN = 100
/** Yotiq telefonda klaviatura ustida juda oz joy qoladi. */
const TIGHT_HEIGHT = 260

export function Dialog({ title, onClose, className = '', closeButton = false, children }: {
  title: string
  onClose: () => void
  className?: string
  /** Sarlavha yonida yopish tugmasi. */
  closeButton?: boolean
  children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  // Layout effekti: tozalash oyna sahifadan o'chirilishidan oldin yurishi kerak.
  useLayoutEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (!dialog.open) dialog.showModal()
    // Aks holda birinchi maydon tanlanib, telefonda klaviatura o'zi ochiladi.
    dialog.focus()

    const view = window.visualViewport
    const fit = () => {
      if (!view) return
      dialog.toggleAttribute('data-tight', view.height < TIGHT_HEIGHT)
      // Android sahifaning o'zini qisqartiradi (index.html, interactive-widget), iPhone esa klaviaturani ustiga chiqaradi.
      const covered = document.documentElement.clientHeight - view.height > KEYBOARD_MIN
      dialog.toggleAttribute('data-keyboard', covered)
      if (!covered) return
      dialog.style.setProperty('--view-top', `${view.offsetTop}px`)
      dialog.style.setProperty('--view-height', `${view.height}px`)
    }
    fit()
    // Klaviatura asta chiqadi: oxirgi o'lcham hodisasiz qolib ketmasin.
    let timers: ReturnType<typeof setTimeout>[] = []
    const settle = () => {
      timers.forEach(clearTimeout)
      timers = [100, 300, 600, 1000].map((ms) => setTimeout(fit, ms))
    }
    dialog.addEventListener('focusin', settle)
    dialog.addEventListener('focusout', settle)
    view?.addEventListener('resize', fit)
    view?.addEventListener('scroll', fit)
    return () => {
      timers.forEach(clearTimeout)
      view?.removeEventListener('resize', fit)
      view?.removeEventListener('scroll', fit)
      // Maydon tanlangan holda o'chirilsa, iPhone klaviatura panelini o'yin ustida qoldiradi.
      if (dialog.contains(document.activeElement)) (document.activeElement as HTMLElement).blur()
      // iPhone klaviatura uchun surgan sahifani joyiga qaytaradi.
      window.scrollTo(0, 0)
    }
  }, [])
  return (
    <dialog ref={ref} tabIndex={-1} className={`card ${className}`} aria-label={title} onClose={onClose}>
      {closeButton ? (
        <header>
          <h2>{title}</h2>
          <button type="button" aria-label={uz.common.close} onClick={onClose}><CloseIcon /></button>
        </header>
      ) : <h2>{title}</h2>}
      {children}
    </dialog>
  )
}
