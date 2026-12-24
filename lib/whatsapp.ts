// WhatsApp admin bot (Baileys). Lightweight, low ban-risk, MongoDB session.
import mongoose from 'mongoose'
import { connectDB } from '@/lib/mongodb'
import { User } from '@/lib/auth'

const G = globalThis as any
G.__wa = G.__wa || { sock: null, linked: false, number: '', busy: false, qr: '', lastAlert: 0 }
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
➕ .adddays email 15 → Add days
👤 .normal email → Normal
ℹ️ .info email → User status
🔍 .find name/email → Search users
👥 .users → Last 10 signups
📊 .stats → Totals
💾 .backup → Export users CSV
⚡ .ping → Speed & RAM
🌐 .web → Official Web App Link
🎄 .xmas → Give 7-day gift to all normal users`

function fmtUser(u: any) {
  const isPrem = u.plan === 'premium' && (!u.premiumUntil || new Date(u.premiumUntil) > new Date())
  const exp = u.premiumUntil ? new Date(u.premiumUntil).toLocaleDateString('en-GB') : 'Lifetime'
  return `👤 ${u.name || 'No name'}\n📧 ${u.email}\n⭐ Plan: ${isPrem ? 'Premium (' + exp + ')' : 'Normal'}`
}

async function run(sock: any, jid: string, text: string, m: any) {
  const [cmd, ...args] = text.trim().split(/\s+/)
  const c = cmd.toLowerCase().slice(1)

  if (c === 'help' || c === 'menu') return HELP

  if (c === 'web' || c === 'link') {
    return `🌐 *HESHAN OFC — Official Web App*

AI Tools, Music, Movies, Images සහ Downloader ඇතුළු සියලුම පහසුකම් එකම තැනකින් ලේසියෙන්ම පාවිච්චි කරන්න.

🔗 https://app.heshanofc.site`
  }

  if (c === 'ping') {
    const mem = Math.round(process.memoryUsage().rss / 1024 / 1024)
    const up = Math.floor(process.uptime() / 60)
    return `⚡ Bot Online\n💾 RAM: ${mem} MB\n⏱️ Uptime: ${up} min`
  }

  await connectDB()

  if (c === 'xmas') {
    const giftUntil = new Date(Date.now() + 7 * 864e5)
    const res = await User.updateMany(
      {
        $or: [
          { plan: { $ne: 'premium' } },
          { plan: 'premium', premiumUntil: { $ne: null, $lte: new Date() } },
        ],
      },
      { $set: { plan: 'premium', premiumUntil: giftUntil } }
    )
    return `🎄 *Merry Christmas Gift Applied!*
🎁 Upgraded Users: ${res.modifiedCount}
⏳ Free Premium Until: ${giftUntil.toLocaleDateString('en-GB')}
(Existing active/lifetime premium users unchanged)`
  }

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

  if (c === 'users') {
    const list: any[] = await User.find({}, { name: 1, email: 1, plan: 1 })
      .sort({ _id: -1 })
      .limit(10)
      .lean()
    if (!list.length) return 'No users found.'
    return '👥 Last 10 Users:\n\n' + list.map((u, i) => `${i + 1}. ${u.name || '-'} (${u.plan})\n   ${u.email}`).join('\n')
  }

  if (c === 'find') {
    const q = args.join(' ').trim()
    if (!q) return '⚠️ Example: .find dinidu'
    const rx = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i')
    const list: any[] = await User.find({ $or: [{ email: rx }, { name: rx }] })
      .limit(5)
      .lean()
    if (!list.length) return `❌ No users matching "${q}"`
    return list.map(fmtUser).join('\n\n')
  }

  if (c === 'backup') {
    const list: any[] = await User.find({}, { name: 1, email: 1, plan: 1, premiumUntil: 1 }).lean()
    const rows = ['name,email,plan,premiumUntil']
    for (const u of list) {
      const name = String(u.name || '').replace(/,/g, ' ')
      const exp = u.premiumUntil ? new Date(u.premiumUntil).toISOString().split('T')[0] : ''
      rows.push(`${name},${u.email},${u.plan || 'normal'},${exp}`)
    }
    const buf = Buffer.from(rows.join('\n'), 'utf-8')
    const date = new Date().toISOString().split('T')[0]
    await sock.sendMessage(
      jid,
      {
        document: buf,
        fileName: `heshan-users-${date}.csv`,
        mimetype: 'text/csv',
        caption: `💾 Backup complete (${list.length} users)`,
      },
      { quoted: m }
    )
    return null
  }

  if (c === 'adddays') {
    const days = Number(args.find((a) => /^\d+$/.test(a))) || 0
    const raw = args.find((a) => !/^\d+$/.test(a))?.replace(/[<>(),]/g, '').toLowerCase()
    if (!raw || !days) return '⚠️ Example: .adddays user@gmail.com 15'
    const email = raw.includes('@') ? raw : `${raw}@gmail.com`
    const existing: any = await User.findOne({ email }).lean()
    if (!existing) return `❌ ${email} not found`
    const base =
      existing.premiumUntil && new Date(existing.premiumUntil) > new Date()
        ? new Date(existing.premiumUntil).getTime()
        : Date.now()
    const nextDate = new Date(base + days * 864e5)
    await User.updateOne({ email }, { $set: { plan: 'premium', premiumUntil: nextDate } })
    return `✅ ${email}\n+${days} days added (until ${nextDate.toLocaleDateString('en-GB')})`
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
    return fmtUser(u)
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

// Call this from your signup/error routes to get instant admin alerts (rate-limited for safety)
export async function notifyAdmin(message: string) {
  try {
    if (!S.sock || !S.linked) return
    const now = Date.now()
    if (now - S.lastAlert < 4000) return
    S.lastAlert = now
    const list = admins()
    if (!list.length) return
    const jid = `${list[0]}@s.whatsapp.net`
    await S.sock.sendMessage(jid, { text: message })
  } catch (e: any) {
    log('alert failed', e?.message)
  }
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
        const res = await run(sock, m.key.remoteJid, text, m)
        if (res) await sock.sendMessage(m.key.remoteJid, { text: res }, { quoted: m })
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
