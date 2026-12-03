/**
 * Account request types.
 *
 * Mirrored from `src/modules/auth/dto/account.dto.ts`. The address endpoints on the
 * same controller belong to the Client app and are deliberately not modelled here.
 */

/** `PATCH /account/me` — `UpdateProfileRequest`. */
export interface UpdateProfileRequest {
  /** 2 to 150 characters. Omitted or empty leaves the name unchanged. */
  fullName?: string
}
