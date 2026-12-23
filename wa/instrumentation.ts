export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    const { startBot } = await import('./lib/whatsapp')
    startBot().catch((e) => console.error('[WA] start failed', e?.message))
  }
}
