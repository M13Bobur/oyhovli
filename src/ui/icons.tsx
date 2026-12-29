import type { ReactNode } from 'react'

const Icon = ({ children }: { children: ReactNode }) => (
  <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="2.4"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {children}
  </svg>
)

export const JumpIcon = () => <Icon><path d="M12 15V4M7 9l5-5 5 5M5 20c4-2 10-2 14 0" /></Icon>
export const SitIcon = () => <Icon><path d="M7 4v9h9M7 13v7M16 13v7M7 8h5" /></Icon>
export const StandIcon = () => <Icon><circle cx="12" cy="5" r="2" /><path d="M12 9v6M12 15l-3 5M12 15l3 5M8 11h8" /></Icon>
export const SettingsIcon = () => <Icon><path d="M4 7h9M19 7h1M4 17h1M11 17h9" /><circle cx="16" cy="7" r="2.5" /><circle cx="8" cy="17" r="2.5" /></Icon>
export const ExpandIcon = () => <Icon><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" /></Icon>
export const ShrinkIcon = () => <Icon><path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" /></Icon>
export const HugIcon = () => <Icon><path d="M12 20s-7.5-4.4-7.5-10A4.2 4.2 0 0 1 12 7.6 4.2 4.2 0 0 1 19.5 10c0 5.6-7.5 10-7.5 10Z" /></Icon>
export const SproutIcon = () => <Icon><path d="M12 20v-9M12 13C12 8 9 6 4.5 6c0 4.5 3 7 7.5 7ZM12 11c0-4 2.5-6 7-6 0 4-2.5 6-7 6Z" /></Icon>
export const DropIcon = () => <Icon><path d="M12 4s6 6.5 6 10.5a6 6 0 0 1-12 0C6 10.5 12 4 12 4Z" /></Icon>
export const BasketIcon = () => <Icon><path d="M4 11h16l-2 9H6zM7.5 11a4.5 4.5 0 0 1 9 0M10 14.5v2.5M14 14.5v2.5" /></Icon>
export const SendIcon = () => <Icon><path d="M12 20V5M5.5 11.5 12 5l6.5 6.5" /></Icon>
export const CloseIcon = () => <Icon><path d="M6 6l12 12M18 6 6 18" /></Icon>
export const MailIcon = () => <Icon><path d="M4 6h16v12H4zM4.5 7l7.5 6 7.5-6" /></Icon>
