import { useSyncExternalStore } from 'react'

const subscribe = () => () => {}

/**
 * False on the server and during hydration, true afterwards.
 * Use it for anything that depends on the viewer's clock or time zone: render the
 * UTC value first (what the server can know), then switch to local time.
 */
export function useIsClient(): boolean {
  return useSyncExternalStore(subscribe, () => true, () => false)
}
