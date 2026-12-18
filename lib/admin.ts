import { cookies } from 'next/headers'
import { verifySessionToken, isOwnerEmail } from '@/lib/auth'

/** Returns the session user only if they are the site owner. */
export async function requireOwner() {
  const store = await cookies()
  const user = verifySessionToken(store.get('heshan_session')?.value)
  return user && isOwnerEmail(user.email) ? user : null
}
