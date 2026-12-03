import { useState } from 'react'
import type { FormEvent } from 'react'

import { useUpdateAccount } from '@/features/account'
import { getErrorMessage } from '@/shared/api/errors'
import { Button } from '@/shared/components/Button'

/**
 * Edit the account's display name.
 *
 * `PATCH /account/me` accepts only `fullName`, 2 to 150 characters, so that is the only
 * editable field on the screen. The same rule is checked here first so an obvious
 * mistake does not cost a round trip; the server stays the authority.
 */
const MIN_LENGTH = 2
const MAX_LENGTH = 150

export function NameForm({ currentName }: { currentName: string }) {
  const update = useUpdateAccount()
  const [value, setValue] = useState(currentName)
  const [localError, setLocalError] = useState<string | undefined>()
  const [saved, setSaved] = useState(false)

  const trimmed = value.trim()
  const unchanged = trimmed === currentName.trim()

  const onSubmit = (event: FormEvent) => {
    event.preventDefault()
    setSaved(false)

    if (trimmed.length < MIN_LENGTH || trimmed.length > MAX_LENGTH) {
      setLocalError(`الاسم يجب أن يكون بين ${MIN_LENGTH} و${MAX_LENGTH} حرفًا.`)
      return
    }

    setLocalError(undefined)
    update.mutate(
      { fullName: trimmed },
      {
        onSuccess: (profile) => {
          setValue(profile.fullName)
          setSaved(true)
        },
      },
    )
  }

  const error = localError ?? (update.isError ? getErrorMessage(update.error) : undefined)

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-3">
      <label className="flex flex-col gap-1.5 text-sm">
        <span className="font-medium text-muted">الاسم الكامل</span>
        <input
          value={value}
          onChange={(event) => {
            setValue(event.target.value)
            setLocalError(undefined)
            setSaved(false)
            update.reset()
          }}
          maxLength={MAX_LENGTH + 20}
          autoComplete="name"
          disabled={update.isPending}
          aria-invalid={error ? true : undefined}
          className="min-h-11 rounded-lg border border-border bg-white px-3 text-secondary"
        />
      </label>

      {error ? (
        <p role="alert" className="text-sm text-error">
          {error}
        </p>
      ) : null}
      {saved && !error ? (
        <p role="status" className="text-sm text-success">
          تم حفظ الاسم.
        </p>
      ) : null}

      <Button type="submit" fullWidth={false} className="self-start" disabled={update.isPending || unchanged}>
        {update.isPending ? 'جارٍ الحفظ…' : 'حفظ الاسم'}
      </Button>
    </form>
  )
}
