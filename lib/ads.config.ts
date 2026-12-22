// Google AdSense settings: the ONLY place ad ids live.
//
// Ads are OFF unless BOTH of these are set (Vercel > Project > Settings > Environment Variables):
//   NEXT_PUBLIC_ADSENSE_ENABLED=true
//   NEXT_PUBLIC_ADSENSE_CLIENT=ca-pub-<your 16 digits>
// Each placement also needs its own ad unit id (NEXT_PUBLIC_ADSENSE_SLOT_*), or that spot stays empty.
// NEXT_PUBLIC_* values are baked in at build time, so redeploy after changing them. See ADS.md.
//
// The env vars are read with literal `process.env.NEXT_PUBLIC_...` names on purpose:
// Next.js only inlines public env vars into browser code when they are written out like that.

export const ADSENSE_PLACEHOLDER_CLIENT = 'ca-pub-XXXXXXXXXXXXXXXX'
export const ADSENSE_PLACEHOLDER_SLOT = 'XXXXXXXXXX'

/** Every spot on the site that can show an ad. */
export const AD_PLACEMENTS = ['storyDetail', 'guideDetail'] as const
export type AdPlacement = (typeof AD_PLACEMENTS)[number]

export interface AdsEnv {
  NEXT_PUBLIC_ADSENSE_ENABLED?: string
  NEXT_PUBLIC_ADSENSE_CLIENT?: string
  NEXT_PUBLIC_ADSENSE_TEST_MODE?: string
  NEXT_PUBLIC_ADSENSE_SLOT_STORY?: string
  NEXT_PUBLIC_ADSENSE_SLOT_GUIDE?: string
}

export interface AdsConfig {
  /** True only when the flag is "true" AND a real publisher id is set. */
  enabled: boolean
  /** ca-pub-... publisher id, or the placeholder when unset. */
  client: string
  /** Adds data-adtest="on" so test traffic is not billed. */
  testMode: boolean
  /** Ad unit id per placement; null when unset or a placeholder (that spot renders nothing). */
  slots: Record<AdPlacement, string | null>
}

const CLIENT_PATTERN = /^ca-pub-\d{16}$/
const SLOT_PATTERN = /^\d{6,}$/

export function isRealClientId(value: string | undefined | null): value is string {
  return typeof value === 'string' && CLIENT_PATTERN.test(value.trim())
}

function cleanSlot(value: string | undefined): string | null {
  const v = value?.trim()
  return v && SLOT_PATTERN.test(v) ? v : null
}

export function resolveAdsConfig(env: AdsEnv): AdsConfig {
  const rawClient = env.NEXT_PUBLIC_ADSENSE_CLIENT?.trim()
  const client = isRealClientId(rawClient) ? rawClient : ADSENSE_PLACEHOLDER_CLIENT
  return {
    enabled: env.NEXT_PUBLIC_ADSENSE_ENABLED === 'true' && client !== ADSENSE_PLACEHOLDER_CLIENT,
    client,
    testMode: env.NEXT_PUBLIC_ADSENSE_TEST_MODE === 'true',
    slots: {
      storyDetail: cleanSlot(env.NEXT_PUBLIC_ADSENSE_SLOT_STORY),
      guideDetail: cleanSlot(env.NEXT_PUBLIC_ADSENSE_SLOT_GUIDE),
    },
  }
}

export const adsConfig: AdsConfig = resolveAdsConfig({
  NEXT_PUBLIC_ADSENSE_ENABLED: process.env.NEXT_PUBLIC_ADSENSE_ENABLED,
  NEXT_PUBLIC_ADSENSE_CLIENT: process.env.NEXT_PUBLIC_ADSENSE_CLIENT,
  NEXT_PUBLIC_ADSENSE_TEST_MODE: process.env.NEXT_PUBLIC_ADSENSE_TEST_MODE,
  NEXT_PUBLIC_ADSENSE_SLOT_STORY: process.env.NEXT_PUBLIC_ADSENSE_SLOT_STORY,
  NEXT_PUBLIC_ADSENSE_SLOT_GUIDE: process.env.NEXT_PUBLIC_ADSENSE_SLOT_GUIDE,
})

export function adsenseScriptSrc(client: string): string {
  return `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(client)}`
}

/** Body for /ads.txt, or null when no real publisher id is set (route answers 404). */
export function adsTxtBody(env: AdsEnv): string | null {
  const client = env.NEXT_PUBLIC_ADSENSE_CLIENT?.trim()
  if (!isRealClientId(client)) return null
  return `google.com, ${client.replace(/^ca-/, '')}, DIRECT, f08c47fec0942fa0\n`
}

/** localStorage key and event the VIP Pass already uses (components/plainnews-client.tsx). */
export const VIP_STORAGE_KEY = 'simplybignews_vip'
export const VIP_CHANGED_EVENT = 'simplybignews_vip_changed'

/**
 * The VIP Pass is sold as "100% Ad-Free Reading", so VIP readers never see ads.
 * VIP status lives in this browser, so the ad box only renders after the page has loaded
 * and confirmed the reader is not VIP.
 */
export function adsAllowedForVip(isVip: boolean): boolean {
  return !isVip
}
