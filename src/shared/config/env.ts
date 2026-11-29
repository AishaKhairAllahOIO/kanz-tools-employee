/**
 * Typed access to public build-time configuration — EMP-0.
 *
 * Only `VITE_*` variables reach the browser bundle, and everything in that bundle
 * is public. Never put a secret, token or key here.
 *
 * No `.env` file exists in this repository yet; the defaults below keep the app
 * buildable until the backend confirms the API base URL (Q1).
 */

/** Base URL for every API request. TBD — API contract not available yet. */
export const API_BASE_URL: string = import.meta.env.VITE_API_BASE_URL ?? '/api'

/** Request timeout in milliseconds. Field users are on mobile data; fail fast and offer retry. */
export const API_TIMEOUT_MS = 15_000

export const IS_DEV = import.meta.env.DEV
