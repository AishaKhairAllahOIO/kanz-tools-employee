/// <reference types="vite/client" />

/**
 * Typed public configuration.
 *
 * Only `VITE_*` variables reach the browser bundle, and everything in that bundle is
 * public. Never declare a secret here.
 */
interface ImportMetaEnv {
  /** Base URL for every API request, e.g. `http://localhost:3000/api/v1`. */
  readonly VITE_API_BASE_URL?: string
  /** `'true'` serves every feature from its in-memory mock instead of the network. */
  readonly VITE_USE_MOCK?: string
  /**
   * The company location sent with dispatch, return pickup and company arrival.
   * The backend has no endpoint to list locations, so it is configured here.
   */
  readonly VITE_COMPANY_LOCATION_ID?: string
  /** Firebase web-app config for push notifications. All optional: push is off without them. */
  readonly VITE_FIREBASE_API_KEY?: string
  readonly VITE_FIREBASE_AUTH_DOMAIN?: string
  readonly VITE_FIREBASE_PROJECT_ID?: string
  readonly VITE_FIREBASE_MESSAGING_SENDER_ID?: string
  readonly VITE_FIREBASE_APP_ID?: string
  /** Web Push certificate public key (VAPID). */
  readonly VITE_FIREBASE_VAPID_KEY?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
