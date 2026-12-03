import type { SVGProps } from 'react'

/**
 * The handful of line icons the interface uses, drawn inline.
 *
 * Inline rather than from an icon package: five small paths do not justify a
 * dependency in the first-load bundle. All inherit `currentColor` and are decorative
 * (`aria-hidden`) — every icon sits next to text that carries the meaning.
 */
function Icon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="size-4 shrink-0"
      {...props}
    />
  )
}

export const ClockIcon = (props: SVGProps<SVGSVGElement>) => (
  <Icon {...props}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7v5l3 2" />
  </Icon>
)

export const BoxIcon = (props: SVGProps<SVGSVGElement>) => (
  <Icon {...props}>
    <path d="m21 8-9-5-9 5 9 5 9-5Z" />
    <path d="M3 8v8l9 5 9-5V8M12 13v8" />
  </Icon>
)

export const ReceiptIcon = (props: SVGProps<SVGSVGElement>) => (
  <Icon {...props}>
    <path d="M6 3h12v18l-3-2-3 2-3-2-3 2V3Z" />
    <path d="M9 8h6M9 12h6" />
  </Icon>
)

/** Points the way the document reads, so it flips in RTL. */
export const ChevronIcon = (props: SVGProps<SVGSVGElement>) => (
  <Icon {...props} className={`size-4 shrink-0 rtl:-scale-x-100 ${props.className ?? ''}`}>
    <path d="m9 6 6 6-6 6" />
  </Icon>
)

/** "Back" — points left in LTR and right in RTL, the way back reads in each. */
export const BackIcon = (props: SVGProps<SVGSVGElement>) => (
  <Icon {...props} className={`size-5 shrink-0 rtl:-scale-x-100 ${props.className ?? ''}`}>
    <path d="m15 18-6-6 6-6" />
  </Icon>
)

export const ListIcon = (props: SVGProps<SVGSVGElement>) => (
  <Icon {...props}>
    <path d="M9 6h11M9 12h11M9 18h11" />
    <path d="M4 6h.01M4 12h.01M4 18h.01" />
  </Icon>
)

export const UserIcon = (props: SVGProps<SVGSVGElement>) => (
  <Icon {...props}>
    <circle cx="12" cy="8" r="4" />
    <path d="M4 21c1-4.5 4.2-7 8-7s7 2.5 8 7" />
  </Icon>
)
