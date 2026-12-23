// WhatsApp admin bot (Baileys). Session is kept in MongoDB so it survives restarts.
import mongoose from 'mongoose'
import { connectDB } from '@/lib/mongodb'
import { User } from '@/lib/auth'

const G = globalThis as any
G.__wa = G.__wa || { sock: null, linked: false, number: '', busy: false, qr: '' }
const S = G.__wa

const col = () => mongoose.connection.db!.collection('wa_auth')
const admins = () =>
  (process.env.WA_ADMINS || '')
    .split(',')
    .map((v) => v.replace(/\D/g, ''))
    .filter(Boolean)
const log = (...a: any[]) => console.log('[WA]', ...a)

function cleanPhone(raw: string): string {
  let n = String(raw || '').replace(/\D/g, '')
  if (n.startsWith('0')) n = '94' + n.slice(1)
  if (!n.startsWith('94') && n.length === 9) n = '94' + n
  return n
}

async function lib() {
  const B: any = await import('@whiskeysockets/baileys')
  const pino = (await import('pino')).default
  return { B, pino }
}

async function mongoAuth(B: any) {
  const read = async (id: string) => {
    const d = await col().findOne({ _id: id } as any)
    return d ? JSON.parse(d.v, B.BufferJSON.reviver) : null
  }
  const write = (id: string, v: any) =>
    col().updateOne(
      { _id: id } as any,
      { $set: { v: JSON.stringify(v, B.BufferJSON.replacer) } },
      { upsert: true }
    )
  const creds = (await read('creds')) || B.initAuthCreds()
  return {
    state: {
      creds,
      keys: {
        get: async (type: string, ids: string[]) => {
          const out: any = {}
          await Promise.all(
            ids.map(async (id) => {
              let v = await read(`${type}-${id}`)
              if (type === 'app-state-sync-key' && v) {
                v = B.proto.Message.AppStateSyncKeyData.fromObject(v)
              }
              out[id] = v
            })
          )
          return out
        },
        set: async (data: any) => {
          await Promise.all(
            Object.entries(data).flatMap(([t, m]: any) =>
              Object.entries(m).map(([id, v]) =>
                v
                  ? write(`${t}-${id}`, v)
                  : col().deleteOne({ _id: `${t}-${id}` } as any)
              )
            )
          )
        },
      },
    },
    saveCreds: () => write('creds', creds),
  }
}

const HELP = `🤖 HESHAN X Admin
👑 .premium email → Lifetime
👑 .premium 7 email → 7 days
👑 .premium 30 email → 30 days
👤 .normal email → Normal
ℹ️ .info email → user status
📊 .stats → totals
(email without @ = @gmail.com)`

async function run(text: string) {
  const [cmd, ...args] = text.trim().split(/\s+/)
  const c = cmd.toLowerCase().slice(1)
  if (c === 'help' || c === 'menu') return HELP
  await connectDB()
  if (c === 'stats') {
    const [t, p] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({
        plan: 'premium',
        $or: [{ premiumUntil: null }, { premiumUntil: { $gt: new Date() } }],
      }),
    ])
    return `📊 Users: ${t}\n👑 Premium: ${p}`
  }
  const days = Number(args.find((a) => a === '7' || a === '30')) || 0
  const raw = args
    .find((a) => a !== '7' && a !== '30' && a !== 'life')
    ?.replace(/[<>(),]/g, '')
    .toLowerCase()
  if (!raw) return '⚠️ Email missing.\n\n' + HELP
  const email = raw.includes('@') ? raw : `${raw}@gmail.com`
  if (c === 'info') {
    const u: any = await User.findOne({ email }).lean()
    if (!u) return `❌ ${email} not found`
    return `👤 ${u.name}\n${email}\nPlan: ${u.plan}${
      u.plan === 'premium'
        ? ' · ' +
          (u.premiumUntil
            ? 'until ' + new Date(u.premiumUntil).toLocaleDateString('en-GB')
            : 'Lifetime')
        : ''
    }`
  }
  if (c === 'premium' || c === 'primium' || c === 'normal') {
    const premium = c !== 'normal'
    const u: any = await User.findOneAndUpdate(
      { email },
      {
        $set: {
          plan: premium ? 'premium' : 'normal',
          premiumUntil:
            premium && days ? new Date(Date.now() + days * 864e5) : null,
        },
      },
      { new: true }
    ).lean()
    if (!u) return `❌ ${email} not found (user must sign up first)`
    return premium
      ? `✅ ${email} → Premium (${days ? days + ' days' : 'Lifetime'})`
      : `✅ ${email} → Normal`
  }
  return '❓ Unknown command. Send .help'
}

async function open() {
  const { B, pino } = await lib()
  const { state, saveCreds } = await mongoAuth(B)
  const isLinked = () => !!state.creds?.me?.id
  const latest: any = await B.fetchLatestBaileysVersion().catch(() => null)
  const make = B.makeWASocket || B.default
  const logger = pino({ level: 'silent' })

  const sock = make({
    auth: {
      creds: state.creds,
      keys: B.makeCacheableSignalKeyStore
        ? B.makeCacheableSignalKeyStore(state.keys, logger)
        : state.keys,
    },
    logger,
    printQRInTerminal: false,
    browser: B.Browsers.ubuntu('Chrome'),
    markOnlineOnConnect: false,
    syncFullHistory: false,
    keepAliveIntervalMs: 30000,
    connectTimeoutMs: 60000,
    ...(latest?.version ? { version: latest.version } : {}),
  })

  S.sock = sock
  S.linked = isLinked()
  S.qr = ''

  sock.ev.on('creds.update', saveCreds)
  sock.ev.on('connection.update', async ({ connection, lastDisconnect, qr }: any) => {
    if (S.sock !== sock) return
    if (qr) S.qr = qr
    if (connection === 'open') {
      S.linked = true
      S.qr = ''
      S.number = String(sock.user?.id || '').split(/[:@]/)[0]
      log('linked successfully as', S.number)
    }
    if (connection === 'close') {
      S.sock = null
      S.qr = ''
      const code = lastDisconnect?.error?.output?.statusCode
      log('closed, code =', code)
      if (code === B.DisconnectReason.loggedOut) {
        S.linked = false
        S.number = ''
        await col().deleteMany({})
      } else {
        // loggedOut නැති ඕනෑම disconnect එකකදී තත්පර 3කින් auto reconnect
        setTimeout(() => startBot().catch((e) => log('restart failed', e?.message)), 3000)
      }
    }
  })

  sock.ev.on('messages.upsert', async ({ messages }: any) => {
    for (const m of messages) {
      const text =
        m.message?.conversation || m.message?.extendedTextMessage?.text || ''
      if (!text.startsWith('.') || !m.key.remoteJid) continue
      const from = String(m.key.participant || m.key.remoteJid).split('@')[0]
      if (!m.key.fromMe && !admins().includes(from)) continue
      try {
        await sock.sendMessage(m.key.remoteJid, { text: await run(text) }, { quoted: m })
      } catch (e: any) {
        await sock.sendMessage(m.key.remoteJid, { text: '⚠️ ' + (e?.message || 'Error') })
      }
    }
  })

  return sock
}

export async function startBot() {
  if (S.sock || S.busy) return
  S.busy = true
  try {
    await connectDB()
    const creds = await col().findOne({ _id: 'creds' } as any)
    if (!creds || !JSON.parse(creds.v).me?.id) {
      log('not linked yet.')
      return
    }
    await open()
  } finally {
    S.busy = false
  }
}

export const status = () => ({
  linked: S.linked,
  number: S.number,
  running: !!S.sock,
  qr: S.qr || '',
})

export async function startQR() {
  if (S.linked) throw new Error('Already linked')
  if (S.busy) throw new Error('Busy, wait 10 seconds')
  S.busy = true
  try {
    const old = S.sock
    S.sock = null
    if (old) { try { old.end(undefined) } catch {} }
    await connectDB()
    await col().deleteMany({})
    await open()
    for (let i = 0; i < 24; i++) {
      if (S.qr) return S.qr
      await new Promise((r) => setTimeout(r, 500))
    }
    throw new Error('QR timeout. Try again.')
  } finally {
    S.busy = false
  }
}

export async function pairCode(number: string) {
  if (S.linked) throw new Error('Already linked')
  if (S.busy) throw new Error('Busy, wait 10 seconds and try again')
  const phone = cleanPhone(number)
  if (phone.length < 10) throw new Error('Invalid phone number. Example: 94719845166')
  S.busy = true
  try {
    const old = S.sock
    S.sock = null
    if (old) { try { old.end(undefined) } catch {} }
    await connectDB()
    await col().deleteMany({})
    const sock = await open()
    return await new Promise<string>((resolve, reject) => {
      let asked = false
      const ask = async () => {
        if (asked) return
        asked = true
        try {
          await new Promise((r) => setTimeout(r, 1500))
          const code = await sock.requestPairingCode(phone)
          log('pairing code issued for', phone)
          clearTimeout(timer)
          resolve(code)
        } catch (e: any) {
          clearTimeout(timer)
          reject(new Error(e?.message || 'Pairing failed'))
        }
      }
      const timer = setTimeout(() => reject(new Error('WhatsApp did not respond. Try again.')), 25000)
      sock.ev.on('connection.update', (u: any) => { if (u.qr) ask() })
      setTimeout(ask, 5000)
    })
  } finally {
    S.busy = false
  }
}
