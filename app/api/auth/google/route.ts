import { NextResponse } from 'next/server'
import mongoose from 'mongoose'
import { User, createSessionToken } from '@/lib/auth'

const MONGODB_URI = process.env.MONGODB_URI || ''
const FIREBASE_API_KEY =
  process.env.NEXT_PUBLIC_FIREBASE_API_KEY ||
  'AIzaSyBFCmPPoJX1hpIUPnvOXk252irPUfIeW-M'

export async function POST(req: Request) {
  try {
    const { idToken } = await req.json()
    if (!idToken) {
      return NextResponse.json({ error: 'Missing Firebase token.' }, { status: 400 })
    }

    const verifyRes = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${FIREBASE_API_KEY}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      }
    )

    const verifyData = await verifyRes.json()
    const fbUser = verifyData?.users?.[0]

    if (!verifyRes.ok || !fbUser?.email) {
      return NextResponse.json({ error: 'Invalid Google sign-in token.' }, { status: 401 })
    }

    const email = String(fbUser.email).trim().toLowerCase()
    const name = String(fbUser.displayName || email.split('@')[0]).trim()
    const avatar = String(fbUser.photoUrl || '').trim()

    if (mongoose.connection.readyState < 1 && MONGODB_URI) {
      await mongoose.connect(MONGODB_URI)
    }

    let user = await User.findOne({ email })
    if (!user) {
      user = await User.create({
        name,
        email,
        avatar,
        provider: 'google',
      })
    } else if (avatar && !user.avatar) {
      user.avatar = avatar
      await user.save()
    }

    const sessionToken = createSessionToken({
      id: String(user._id),
      name: user.name,
      email: user.email,
      avatar: user.avatar || avatar || '',
    })

    const res = NextResponse.json({
      ok: true,
      user: {
        id: String(user._id),
        name: user.name,
        email: user.email,
        avatar: user.avatar || avatar || '',
      },
    })

    res.cookies.set('heshan_session', sessionToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 30 * 24 * 60 * 60,
    })

    return res
  } catch {
    return NextResponse.json({ error: 'Google sign-in failed. Please try again.' }, { status: 500 })
  }
}
