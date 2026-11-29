import axios from 'axios'

import { API_BASE_URL, API_TIMEOUT_MS } from '@/shared/config/env'

/**
 * The single Axios instance for the whole application — EMP-0.
 *
 * Rules:
 *  - Components never import this. The only path is:
 *      component -> feature hook -> feature api function -> this client
 *  - Feature `api/*.ts` modules are the only legitimate importers.
 *  - Endpoint paths live in feature api modules, never here.
 *
 * Intentionally NOT configured yet:
 *  - No Authorization request interceptor. The auth contract is unknown
 *    (TBD — API contract not available yet, question Q3). Added in EMP-1.
 *  - No 401 response interceptor / expired-session handling. Added in EMP-1.
 *  - No endpoint functions of any kind.
 */
export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: API_TIMEOUT_MS,
  headers: {
    Accept: 'application/json',
  },
})

// TODO(EMP-1): add the bearer request interceptor and the single global 401 handler
// once the backend confirms the token scheme and the "current employee" endpoint.
