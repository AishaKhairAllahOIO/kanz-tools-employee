/**
 * Auth-specific error types — EMP-1.
 *
 * Not every auth failure comes from the network. The role check happens entirely on
 * the client, so it needs an error of its own that the form can recognise without
 * inspecting an Axios error.
 */

/**
 * Thrown when login succeeded but the account is not an Employee.
 *
 * `POST /auth/login` is shared by the whole platform and the Swagger does not restrict
 * it by role, so a perfectly valid CLIENT, PROVIDER or ADMIN can authenticate here.
 * They must not receive an Employee session.
 */
export class EmployeeRoleError extends Error {
  readonly name = 'EmployeeRoleError'

  constructor() {
    super('Authenticated account does not have the EMPLOYEE role.')
  }
}

export function isEmployeeRoleError(error: unknown): error is EmployeeRoleError {
  return error instanceof EmployeeRoleError
}
