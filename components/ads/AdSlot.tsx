'use client'

import { useEffect, useRef, useSyncExternalStore } from 'react'
import Script from 'next/script'
import {
  adsConfig,
  adsAllowedForVip,
  adsenseScriptSrc,
  VIP_CHANGED_EVENT,
  VIP_STORAGE_KEY,
  type AdPlacement,
} from '@/lib/ads.config'
import { cn } from '@/lib/utils'

declare global {
  interface Window {
    adsbygoogle?: unknown[]
  }
}

const VIP_EVENTS = ['storage', VIP_CHANGED_EVENT]

function subscribeVip(onChange: () => void) {
  VIP_EVENTS.forEach((e) => window.addEventListener(e, onChange))
  return () => VIP_EVENTS.forEach((e) => window.removeEventListener(e, onChange))
}
function readVip(): 'vip' | 'free' {
  try {
    return localStorage.getItem(VIP_STORAGE_KEY) === 'true' ? 'vip' : 'free'
  } catch {
    return 'vip' // storage blocked: fail closed, show no ad
  }
}
// 'unknown' on the server and during hydration, so VIP readers never get an ad flash.
const readVipOnServer = (): 'unknown' => 'unknown'

interface AdSlotProps {
  placement: AdPlacement
  /** Space reserved before the ad loads, so the page does not jump. */
  minHeight?: number
  className?: string
}

/**
 * One responsive Google AdSense unit. Renders nothing at all when ads are off, the placement
 * has no ad unit id, or the reader has the VIP Pass (sold as ad-free).
 */
export function AdSlot({ placement, minHeight = 120, className }: AdSlotProps) {
  const slot = adsConfig.slots[placement]
  if (!adsConfig.enabled || !slot) return null
  return <VipGate slot={slot} minHeight={minHeight} className={className} />
}

function VipGate({ slot, minHeight, className }: { slot: string; minHeight: number; className?: string }) {
  const vip = useSyncExternalStore(subscribeVip, readVip, readVipOnServer)
  if (vip === 'unknown' || !adsAllowedForVip(vip === 'vip')) return null
  return <AdUnit slot={slot} minHeight={minHeight} className={className} />
}

function AdUnit({ slot, minHeight, className }: { slot: string; minHeight: number; className?: string }) {
  const insRef = useRef<HTMLModElement>(null)
  const pushed = useRef(false)

  useEffect(() => {
    const ins = insRef.current
    if (pushed.current || !ins || ins.getAttribute('data-adsbygoogle-status')) return
    pushed.current = true
    try {
      ;(window.adsbygoogle = window.adsbygoogle || []).push({})
    } catch {
      // Ad blockers and AdSense errors must never break the page.
    }
  }, [])

  return (
    <aside
      aria-label="Advertisement"
      className={cn(
        // .ad-slot (globals.css) collapses the box when Google has no ad to show.
        'ad-slot w-full rounded-2xl border-2 border-border/70 bg-muted/30 p-4',
        className
      )}
    >
      <Script
        id="adsbygoogle-js"
        src={adsenseScriptSrc(adsConfig.client)}
        strategy="afterInteractive"
        crossOrigin="anonymous"
      />
      <p className="mb-2 text-xs font-black uppercase tracking-wider text-muted-foreground">Advertisement</p>
      <div style={{ minHeight }}>
        <ins
          ref={insRef}
          className="adsbygoogle"
          style={{ display: 'block', width: '100%', minHeight }}
          data-ad-client={adsConfig.client}
          data-ad-slot={slot}
          data-ad-format="auto"
          data-full-width-responsive="true"
          {...(adsConfig.testMode ? { 'data-adtest': 'on' } : {})}
        />
      </div>
    </aside>
  )
}
