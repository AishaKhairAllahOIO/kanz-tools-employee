import { Logo } from '@/shared/components/Logo'

/**
 * The navy bar that sits above every auth screen.
 *
 * The Kanz Tools design puts a shop navigation here — home, packages, products, a
 * cart and a sign-in button. None of that exists in the Employee app: an employee
 * does not browse a catalogue, and a sign-in button on the sign-in page is noise.
 * What carries over is the bar itself, so the two products look like one system.
 */
export function AuthHeader() {
  return (
    <header className="rounded-b-2xl bg-linear-to-l from-header to-[color-mix(in_srgb,var(--color-header)_78%,black)] shadow-md shadow-header/20">
      <div className="flex h-16 w-full items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <Logo className="h-9 w-auto" />
          <span aria-hidden="true" className="h-6 w-px bg-white/25" />
          <span className="text-base font-bold text-white sm:text-lg">كنز تولز</span>
        </div>
        <span className="text-xs font-medium text-white/70 sm:text-sm">تطبيق الموظف</span>
      </div>
    </header>
  )
}
