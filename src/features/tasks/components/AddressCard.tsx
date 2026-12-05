import type { DeliveryAddressSnapshot } from '../types'

/**
 * The delivery address, as frozen onto the order at checkout.
 *
 * A snapshot rather than a live record, so it is labelled plainly and never offered
 * for editing.
 *
 * Two affordances the employee actually needs in the field: tap the phone number to
 * call, and tap the coordinates to open the device's map application. Both are only
 * rendered when the data is present — most snapshot fields are nullable.
 */
interface AddressCardProps {
  address: DeliveryAddressSnapshot
  /** The heading. Defaults to the delivery wording; a technician visit says "عنوان الزيارة". */
  title?: string
}

export function AddressCard({ address, title = 'عنوان التسليم' }: AddressCardProps) {
  // Street / building / floor / apartment are each optional; join what exists.
  const line = [address.street, address.building, address.floor && `طابق ${address.floor}`, address.apartment && `شقة ${address.apartment}`]
    .filter(Boolean)
    .join('، ')

  // A visit's address may lack either part, so join what exists instead of printing a stray dash.
  const area = [address.city, address.area].filter(Boolean).join(' — ')

  const hasCoordinates = Boolean(address.latitude && address.longitude)

  return (
    <section className="rounded-xl border border-border bg-card p-4">
      <h2 className="font-semibold text-secondary">{title}</h2>

      <dl className="mt-3 flex flex-col gap-2 text-sm">
        {address.recipientName ? (
          <div className="flex gap-2">
            <dt className="shrink-0 text-muted">المستلم:</dt>
            <dd className="text-secondary">{address.recipientName}</dd>
          </div>
        ) : null}

        {address.recipientPhone ? (
          <div className="flex gap-2">
            <dt className="shrink-0 text-muted">الهاتف:</dt>
            <dd>
              <a
                href={`tel:${address.recipientPhone}`}
                dir="ltr"
                className="font-medium text-primary hover:underline hover:underline-offset-4"
              >
                {address.recipientPhone}
              </a>
            </dd>
          </div>
        ) : null}

        {area ? (
          <div className="flex gap-2">
            <dt className="shrink-0 text-muted">المنطقة:</dt>
            <dd className="text-secondary">{area}</dd>
          </div>
        ) : null}

        {line ? (
          <div className="flex gap-2">
            <dt className="shrink-0 text-muted">التفاصيل:</dt>
            <dd className="text-secondary">{line}</dd>
          </div>
        ) : null}

        {address.additionalDirections ? (
          <div className="flex gap-2">
            <dt className="shrink-0 text-muted">ملاحظات:</dt>
            <dd className="text-secondary">{address.additionalDirections}</dd>
          </div>
        ) : null}
      </dl>

      {hasCoordinates ? (
        <a
          href={`https://www.google.com/maps/search/?api=1&query=${address.latitude},${address.longitude}`}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-4 flex min-h-11 items-center justify-center rounded-lg border border-primary/40 bg-primary-soft px-4 text-sm font-semibold text-secondary transition-colors hover:bg-primary/15"
        >
          فتح الموقع على الخريطة
        </a>
      ) : null}
    </section>
  )
}
