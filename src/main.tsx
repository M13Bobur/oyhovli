import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { rememberInviteFromUrl } from './net/invite'
import { rememberReplyFromUrl } from './net/oauth'
import './styles.css'

rememberInviteFromUrl()
rememberReplyFromUrl()

// Yuborilgach klaviatura yopiladi: maydon bilan birga yo'qolsa, iPhone'da uning paneli ekranda qoladi.
document.addEventListener('submit', (e) => {
  if (e.target instanceof HTMLElement && 'keepFocus' in e.target.dataset) return
  if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
}, true)

const root = document.getElementById('root')
if (!root) throw new Error('#root topilmadi')
createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
