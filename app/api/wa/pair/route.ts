import { NextResponse } from 'next/server'
import { requireOwner } from '@/lib/admin'
import { pairCode, startQR, status } from '@/lib/whatsapp'

export const dynamic = 'force-dynamic'

export async function GET() {
  if (!(await requireOwner())) return NextResponse.json({ error: 'Unauthorized' }, { status: 403 })
  return NextResponse.json(status())
}

export async function POST(req: Request) {
  if (!(await requireOwner())) return NextResponse.json({ error: 'Unauthorized' }, { status: 403 })
  try {
    const { number, mode } = await req.json()
    if (mode === 'qr') {
      const qr = await startQR()
      return NextResponse.json({ qr })
    }
    if (!/^\d{9,15}$/.test(String(number).replace(/\D/g, ''))) {
      throw new Error('Number format: 94719845166')
    }
    return NextResponse.json({ code: await pairCode(String(number)) })
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || 'Failed' }, { status: 400 })
  }
}
