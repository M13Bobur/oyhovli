import type { ErrorKey } from '../net/api'
import { uz } from '../texts/uz'

export function ErrorText({ error }: { error: ErrorKey | null }) {
  return error && <p className="error" role="alert">{uz.errors[error]}</p>
}
