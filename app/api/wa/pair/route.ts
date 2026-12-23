import { NextResponse } from 'next/server'
import { requireOwner } from '@/lib/admin'
import { pairCode, status } from '@/lib/whatsapp'

export const dynamic = 'force-dynamic'

export async function GET() {
  if (!(await requireOwner())) return NextResponse.json({ error: 'Unauthorized' }, { status: 403 })
  return NextResponse.json(status())
}

export async function POST(req: Request) {
  if (!(await requireOwner())) return NextResponse.json({ error: 'Unauthorized' }, { status: 403 })
  try {
    const { number } = await req.json()
    if (!/^\d{9,15}$/.test(String(number).replace(/\D/g, ''))) throw new Error('Number format: 94771234567')
    return NextResponse.json({ code: await pairCode(String(number)) })
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || 'Failed' }, { status: 400 })
  }
}
