import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { rememberInviteFromUrl } from './net/invite'
import './styles.css'

rememberInviteFromUrl()

// Yuborilgach klaviatura yopiladi: maydon bilan birga yo'qolsa, iPhone'da uning paneli ekranda qoladi.
document.addEventListener('submit', () => {
  if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
}, true)

const root = document.getElementById('root')
if (!root) throw new Error('#root topilmadi')
createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
