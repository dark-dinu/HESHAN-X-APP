'use client'
import React, { createContext, useContext, useEffect, useState } from 'react'

export type LangCode = 'en' | 'si' | 'ar'

type Dict = {
  [key: string]: string
}

const TRANSLATIONS: Record<LangCode, Dict> = {
  en: {
    brandSub: 'Encrypted Proxy • All-In-One Media Engine',
    heroTitlePrefix: 'Download',
    heroTitleSuffix: 'Media',
    heroSub: 'Paste any link or WhatsApp number. Platform & best quality are auto-detected.',
    paste: 'Paste',
    clear: 'Clear',
    download: 'Download',
    vipActive: 'VIP Premium Active • Unlimited 4K Downloads & Zero Ads',
    todayDownloads: "Today's Downloads:",
    left: 'Left',
    bonusActive: '+5 Bonus Active',
    freeBonusBtn: '+5 Free (Share)',
    unlockVip: 'Unlock VIP 👑',
    vipShowcaseTitle: 'VIP PRO STUDIO FEATURES',
    vipBadge: 'PREMIUM',
    vip4kTitle: '4K 60fps Ultra HD',
    vip4kDesc: 'Lossless cinema resolution without compression',
    vipAudioTitle: '320kbps Studio Master',
    vipAudioDesc: 'Crystal clear FLAC/MP3 audio extraction',
    vipAiTitle: 'HESHAN AI Enhancer',
    vipAiDesc: 'Upscale blurry photos to 4K DSLR clarity',
    vipBatchTitle: 'Zero-Wait & No Ads',
    vipBatchDesc: 'Direct priority servers & uninterrupted speed',
    menuTitle: 'Navigation & Settings',
    menuSubtitle: 'Official App • app.heshanofc.site',
    settings: 'Settings',
    language: 'Language',
    animations: 'Smooth Animations',
    snowEffect: 'Christmas Snowfall',
    dataSaver: 'Data Saver Mode',
    contactDev: 'Contact Developer',
    privacyPolicy: 'Privacy & Zero-Log Policy',
    termsPolicy: 'Terms & DMCA Policy',
    upgradeVipCta: 'Get VIP Premium Access',
    vipModalTitle: 'Upgrade to HESHAN OFC VIP',
    vipModalSub: 'Unlock unlimited 4K downloads, zero ads, priority proxy speed & full AI Studio.',
    vipWhatsappBtn: 'Activate VIP via WhatsApp',
    devModalTitle: 'Official Developer Support',
    devModalSub: 'Need VIP activation, custom bots, or business inquiries? Contact directly.',
    chatWhatsapp: 'Chat on WhatsApp (+94 71 984 5166)',
    close: 'Close',
  },
  si: {
    brandSub: 'ආරක්ෂිත ප්‍රොක්සි • සියලුම මාධ්‍ය එකම තැනකින්',
    heroTitlePrefix: 'ඩවුන්ලෝඩ් කරන්න',
    heroTitleSuffix: 'මීඩියා',
    heroSub: 'ඕනෑම ලින්ක් එකක් හෝ WhatsApp අංකයක් Paste කරන්න. ස්වයංක්‍රීයව හඳුනාගනී.',
    paste: 'Paste',
    clear: 'මකන්න',
    download: 'ඩවුන්ලෝඩ්',
    vipActive: 'VIP Premium සක්‍රීයයි • අසීමිත 4K ඩවුන්ලෝඩ් සහ දැන්වීම් නැත',
    todayDownloads: 'අද ඩවුන්ලෝඩ් ප්‍රමාණය:',
    left: 'ඉතිරියි',
    bonusActive: '+5 බෝනස් සක්‍රීයයි',
    freeBonusBtn: '+5 නොමිලේ (Share)',
    unlockVip: 'VIP ගන්න 👑',
    vipShowcaseTitle: 'VIP PRO විශේෂ පහසුකම්',
    vipBadge: 'VIP පමණයි',
    vip4kTitle: '4K 60fps Ultra HD',
    vip4kDesc: 'කිසිදු කොලිටි අඩුවීමකින් තොරව සුපැහැදිලි වීඩියෝ',
    vipAudioTitle: '320kbps Studio Audio',
    vipAudioDesc: 'උපරිම ශබ්ද තත්ත්වයෙන් ගීත ඩවුන්ලෝඩ් කරන්න',
    vipAiTitle: 'HESHAN AI Enhancer',
    vipAiDesc: 'බොඳ වූ ඡායාරූප 4K DSLR මට්ටමට පැහැදිලි කරන්න',
    vipBatchTitle: 'පෝලිම් සහ දැන්වීම් නැත',
    vipBatchDesc: 'වේගවත්ම VIP සර්වර් හරහා ක්ෂණික ඩවුන්ලෝඩ්',
    menuTitle: 'මෙනුව සහ සැකසුම්',
    menuSubtitle: 'නිල වෙබ් අඩවිය • app.heshanofc.site',
    settings: 'සැකසුම් (Settings)',
    language: 'භාෂාව (Language)',
    animations: 'සුමට සජීවීකරණ (Animations)',
    snowEffect: 'නත්තල් හිම වැටීම (Snow)',
    dataSaver: 'ඩේටා ඉතිරි කිරීම (Data Saver)',
    contactDev: 'Developer සම්බන්ධ කරගන්න',
    privacyPolicy: 'පෞද්ගලිකත්ව ප්‍රතිපත්තිය (Privacy)',
    termsPolicy: 'නීති සහ කොන්දේසි (Policy)',
    upgradeVipCta: 'VIP Premium ලබාගන්න',
    vipModalTitle: 'HESHAN OFC VIP වෙත මාරු වන්න',
    vipModalSub: 'අසීමිත 4K ඩවුන්ලෝඩ්, දැන්වීම් රහිත අත්දැකීම සහ AI Studio සම්පූර්ණයෙන්ම විවෘත කරගන්න.',
    vipWhatsappBtn: 'WhatsApp හරහා VIP සක්‍රීය කරගන්න',
    devModalTitle: 'නිල Developer සහාය',
    devModalSub: 'VIP ලබාගැනීමට හෝ තාක්ෂණික සහාය සඳහා කෙලින්ම සම්බන්ධ වන්න.',
    chatWhatsapp: 'WhatsApp පණිවිඩයක් යවන්න (+94 71 984 5166)',
    close: 'වසන්න',
  },
  ar: {
    brandSub: 'بروكسي مشفر • محرك الوسائط الشامل',
    heroTitlePrefix: 'تحميل وسائط',
    heroTitleSuffix: '',
    heroSub: 'الصق أي رابط أو رقم واتساب. سيتم التعرف على المنصة تلقائيًا.',
    paste: 'لصق',
    clear: 'مسح',
    download: 'تحميل',
    vipActive: 'عضوية VIP مفعلة • تحميل 4K غير محدود وبدون إعلانات',
    todayDownloads: 'تحميلات اليوم:',
    left: 'متبقي',
    bonusActive: '+5 مكافأة مفعلة',
    freeBonusBtn: '+5 مجاناً (مشاركة)',
    unlockVip: 'ترقية VIP 👑',
    vipShowcaseTitle: 'ميزات استوديو VIP الاحترافية',
    vipBadge: 'VIP فقط',
    vip4kTitle: 'دقة فائقة 4K 60fps',
    vip4kDesc: 'جودة سينمائية أصلية بدون ضغط',
    vipAudioTitle: 'صوت استوديو 320kbps',
    vipAudioDesc: 'استخراج صوت نقي بأعلى جودة',
    vipAiTitle: 'محسن الصور HESHAN AI',
    vipAiDesc: 'تحويل الصور الضبابية إلى دقة 4K احترافية',
    vipBatchTitle: 'بدون انتظار أو إعلانات',
    vipBatchDesc: 'خوادم VIP سريعة ومباشرة',
    menuTitle: 'القائمة والإعدادات',
    menuSubtitle: 'الموقع الرسمي • app.heshanofc.site',
    settings: 'الإعدادات',
    language: 'اللغة',
    animations: 'الرسوم المتحركة السلسة',
    snowEffect: 'تساقط الثلوج (الكريسماس)',
    dataSaver: 'وضع توفير البيانات',
    contactDev: 'تواصل مع المطور',
    privacyPolicy: 'سياسة الخصوصية والأمان',
    termsPolicy: 'الشروط وسياسة الاستخدام',
    upgradeVipCta: 'احصل على عضوية VIP',
    vipModalTitle: 'الترقية إلى HESHAN OFC VIP',
    vipModalSub: 'افتح التحميل غير المحدود بدقة 4K، بدون إعلانات، وسرعة قصوى.',
    vipWhatsappBtn: 'تفعيل VIP عبر واتساب',
    devModalTitle: 'الدعم الرسمي للمطور',
    devModalSub: 'لتفعيل VIP أو الاستفسارات، تواصل مع المطور مباشرة.',
    chatWhatsapp: 'مراسلة واتساب (+94 71 984 5166)',
    close: 'إغلاق',
  },
}

type I18nContextType = {
  lang: LangCode
  setLang: (l: LangCode) => void
  t: (key: string) => string
  animationsOn: boolean
  setAnimationsOn: (v: boolean) => void
  snowOn: boolean
  setSnowOn: (v: boolean) => void
  dataSaver: boolean
  setDataSaver: (v: boolean) => void
  vipModalOpen: boolean
  setVipModalOpen: (v: boolean) => void
  vipFeatureName: string
  openVipFor: (feature?: string) => void
}

const I18nContext = createContext<I18nContextType | null>(null)

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<LangCode>('en')
  const [animationsOn, setAnimationsOnState] = useState(true)
  const [snowOn, setSnowOnState] = useState(true)
  const [dataSaver, setDataSaverState] = useState(false)
  const [vipModalOpen, setVipModalOpen] = useState(false)
  const [vipFeatureName, setVipFeatureName] = useState('4K Ultra HD & Zero Ads')

  useEffect(() => {
    try {
      const savedLang = localStorage.getItem('heshan_lang') as LangCode
      if (savedLang && TRANSLATIONS[savedLang]) setLangState(savedLang)
      const savedAnim = localStorage.getItem('heshan_anim')
      if (savedAnim === 'false') setAnimationsOnState(false)
      const savedSnow = localStorage.getItem('heshan_snow')
      if (savedSnow === 'false') setSnowOnState(false)
      const savedData = localStorage.getItem('heshan_data_saver')
      if (savedData === 'true') setDataSaverState(true)
    } catch {}
  }, [])

  useEffect(() => {
    document.documentElement.lang = lang
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'
    try {
      localStorage.setItem('heshan_lang', lang)
    } catch {}
  }, [lang])

  useEffect(() => {
    document.documentElement.classList.toggle('reduce-anim', !animationsOn)
    try {
      localStorage.setItem('heshan_anim', String(animationsOn))
    } catch {}
  }, [animationsOn])

  useEffect(() => {
    try {
      localStorage.setItem('heshan_snow', String(snowOn))
    } catch {}
  }, [snowOn])

  useEffect(() => {
    try {
      localStorage.setItem('heshan_data_saver', String(dataSaver))
    } catch {}
  }, [dataSaver])

  const setLang = (l: LangCode) => setLangState(l)
  const setAnimationsOn = (v: boolean) => setAnimationsOnState(v)
  const setSnowOn = (v: boolean) => setSnowOnState(v)
  const setDataSaver = (v: boolean) => setDataSaverState(v)

  const openVipFor = (feature?: string) => {
    setVipFeatureName(feature || '4K Ultra HD & Zero Ads')
    setVipModalOpen(true)
  }

  const t = (key: string) => TRANSLATIONS[lang]?.[key] || TRANSLATIONS.en[key] || key

  return (
    <I18nContext.Provider
      value={{
        lang,
        setLang,
        t,
        animationsOn,
        setAnimationsOn,
        snowOn,
        setSnowOn,
        dataSaver,
        setDataSaver,
        vipModalOpen,
        setVipModalOpen,
        vipFeatureName,
        openVipFor,
      }}
    >
      {children}
    </I18nContext.Provider>
  )
}

export function useI18n() {
  const ctx = useContext(I18nContext)
  if (!ctx) {
    return {
      lang: 'en' as LangCode,
      setLang: () => {},
      t: (k: string) => TRANSLATIONS.en[k] || k,
      animationsOn: true,
      setAnimationsOn: () => {},
      snowOn: true,
      setSnowOn: () => {},
      dataSaver: false,
      setDataSaver: () => {},
      vipModalOpen: false,
      setVipModalOpen: () => {},
      vipFeatureName: 'VIP Premium',
      openVipFor: () => {},
    }
  }
  return ctx
}
