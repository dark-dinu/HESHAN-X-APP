import { NextResponse } from 'next/server'
import { startBot, status } from '@/lib/whatsapp'

export const dynamic = 'force-dynamic'

export async function GET() {
  const s = status()
  if (!s.running) {
    startBot().catch(() => {})
  }
  return NextResponse.json({
    ok: true,
    linked: s.linked,
    running: s.running,
    time: new Date().toISOString(),
  })
}
