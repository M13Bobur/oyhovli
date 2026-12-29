import { lazy, Suspense, useEffect } from 'react'
import { configProblem } from './net/supabase'
import { AuthScreen } from './screens/AuthScreen'
import { LoadBoundary, Message } from './screens/Message'
import { PairScreen } from './screens/PairScreen'
import { retry, startSession, useSession } from './stores/session'
import { uz } from './texts/uz'

// 3D qism katta: kirish ekrani uni kutmaydi.
const GameScreen = lazy(() => import('./screens/GameScreen').then((m) => ({ default: m.GameScreen })))
const ProfileScreen = lazy(() => import('./screens/ProfileScreen').then((m) => ({ default: m.ProfileScreen })))

function Screen() {
  const stage = useSession((s) => s.stage)
  switch (stage) {
    case 'unconfigured':
      return <Message text={uz.problems[configProblem ?? 'missing']} />
    case 'loading':
      return <Message text={uz.common.loading} />
    case 'failed':
      return <Message text={uz.problems.failed} action={uz.common.retry} onAction={retry} />
    case 'signedOut':
      return <AuthScreen />
    case 'needsProfile':
      return <ProfileScreen />
    case 'unpaired':
      return <PairScreen />
    case 'paired':
      return <GameScreen />
  }
}

export function App() {
  useEffect(() => startSession(), [])
  return (
    <main>
      <LoadBoundary>
        <Suspense fallback={<Message text={uz.common.loading} />}>
          <Screen />
        </Suspense>
      </LoadBoundary>
    </main>
  )
}
