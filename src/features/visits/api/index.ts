import * as visitsApiReal from './visitsApi'

/**
 * The visits feature's API entry point.
 *
 * There is deliberately no mock for this feature: it is a single screen over two
 * endpoints, and it is exercised against the real backend.
 */
export const visitsApi = visitsApiReal
