import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import mongoose from 'mongoose'
import { User, verifySessionToken, isOwnerEmail } from '@/lib/auth'

const MONGODB_URI = process.env.MONGODB_URI || ''
const DEV_EMAIL = 'damiyamalinda@gmail.com'

async function ensureDb() {
  if (mongoose.connection.readyState >= 1) return
  if (!MONGODB_URI) throw new Error('MONGODB_URI is missing')
  await mongoose.connect(MONGODB_URI)
}

export const dynamic = 'force-dynamic'

export async function GET() {
  try {
    await ensureDb()
    const col = mongoose.connection.db!.collection('users')

    const topUsers = await col
      .find(
        {
          email: { $ne: DEV_EMAIL },
          name: { $not: /^heshan\s*ofc$/i },
          downloads: { $gt: 0 },
        },
        { projection: { name: 1, avatar: 1, downloads: 1, _id: 0 } }
      )
      .sort({ downloads: -1 })
      .limit(3)
      .toArray()

    return NextResponse.json({
      topUser: topUsers[0] || null,
      leaders: topUsers,
    })
  } catch (e: any) {
    return NextResponse.json({ topUser: null, leaders: [], error: e?.message }, { status: 500 })
  }
}

export async function POST() {
  try {
    const cookieStore = await cookies()
    const token = cookieStore.get('heshan_session')?.value
    const sessionUser = verifySessionToken(token)
    if (!sessionUser?.email) {
      return NextResponse.json({ ok: true, skipped: 'guest' })
    }

    const email = sessionUser.email.trim().toLowerCase()
    const name = String(sessionUser.name || '').trim()

    // Developer / HESHAN OFC කොච්චර download කරත් count එක add වෙන්නේ නෑ
    if (
      email === DEV_EMAIL ||
      isOwnerEmail(email) ||
      /^heshan\s*ofc$/i.test(name)
    ) {
      return NextResponse.json({ ok: true, skipped: 'developer' })
    }

    await ensureDb()
    const col = mongoose.connection.db!.collection('users')
    await col.updateOne({ email }, { $inc: { downloads: 1 } })

    return NextResponse.json({ ok: true })
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: e?.message }, { status: 500 })
  }
}
