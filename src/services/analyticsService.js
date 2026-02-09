// Safe Firebase Analytics initializer for browser-only usage and local fallback
// Usage: import { initAnalytics } from '../services/analyticsService'; await initAnalytics();
import { initializeApp, getApps } from 'firebase/app'
import { getAnalytics, isSupported } from 'firebase/analytics'
import { firebaseConfig, isFirebaseConfigured } from './firebaseConfig'

let analyticsInstance = null

export async function initAnalytics() {
  try {
    if (analyticsInstance) return analyticsInstance
    if (typeof window === 'undefined') return null // SSR/Node guard
    if (!isFirebaseConfigured()) return null

    // Reuse existing app if already initialized elsewhere
    const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig)

    // Only enable analytics if supported in this environment (e.g., no in private mode)
    const supported = await isSupported().catch(() => false)
    if (!supported) return null

    analyticsInstance = getAnalytics(app)
    return analyticsInstance
  } catch (_) {
    // Silently ignore analytics failures; app should not break
    return null
  }
}
