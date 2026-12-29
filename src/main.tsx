import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { rememberInviteFromUrl } from './net/invite'
import './styles.css'

rememberInviteFromUrl()

const root = document.getElementById('root')
if (!root) throw new Error('#root topilmadi')
createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
