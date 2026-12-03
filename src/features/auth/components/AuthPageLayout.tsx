import type { ReactNode } from 'react'

import { BrandImage } from '@/shared/components/BrandImage'
import type { BrandImageName } from '@/shared/components/BrandImage'

import { AuthHeader } from './AuthHeader'

/**
 * Shared frame for the four auth pages.
 *
 * Follows the Kanz Tools design: the navy bar, a pale blue field, and a white card
 * with the screen's title above it, framed by the brand photography.
 *
 * Two layouts from one source:
 *   phone     a photo banner above the title, then the card
 *   desktop   the card on one half, a full-height photo panel on the other
 *
 * The photo differs per page (`hero`), so the four screens of the sign-in journey feel
 * related without being identical. Mobile-first: `min-h-dvh` rather than `100vh` so the
 * on-screen keyboard cannot push the submit button out of the viewport.
 */
interface AuthPageLayoutProps {
  title: string
  description?: ReactNode
  children: ReactNode
  footer?: ReactNode
  hero?: BrandImageName
}

export function AuthPageLayout({
  title,
  description,
  children,
  footer,
  hero = 'bag',
}: AuthPageLayoutProps) {
  return (
    <div className="flex min-h-dvh flex-col bg-surface">
      <AuthHeader />

      <div className="flex flex-1 flex-col lg:grid lg:grid-cols-2 lg:gap-6 lg:p-6">
        <main className="flex flex-1 items-center justify-center px-4 py-6 sm:py-10">
          <div className="w-full max-w-md">
            <BrandImage
              name={hero}
              eager
              sizes="(min-width: 448px) 448px, 100vw"
              className="mb-6 h-36 w-full rounded-2xl object-cover shadow-sm sm:h-44 lg:hidden"
            />

            <h1 className="mb-5 text-center text-2xl font-bold text-secondary sm:mb-7 sm:text-3xl">
              {title}
            </h1>

            <div className="rounded-2xl bg-white p-5 shadow-sm sm:p-7">
              {description ? (
                <div className="mb-5 text-center text-sm text-muted">{description}</div>
              ) : null}

              {children}
            </div>

            {footer ? <div className="mt-5 text-center text-sm">{footer}</div> : null}
          </div>
        </main>

        {/*
          Desktop: a framed photo panel beside the form. Its height follows the window
          (clamped between 20rem and 34rem) and its width stops at 36rem, so at 100%
          zoom on a large monitor it stays about the size of the form card instead of
          stretching to fill the whole column. A navy gradient from the bottom carries a
          short line of text and blends the photo into the brand colour.
        */}
        <aside aria-hidden="true" className="hidden items-center justify-center lg:flex">
          <div className="relative h-[clamp(20rem,calc(100dvh-13rem),34rem)] w-full max-w-xl overflow-hidden rounded-3xl bg-header shadow-lg shadow-header/20">
            <BrandImage
              name={hero}
              eager
              sizes="(min-width: 1280px) 576px, 45vw"
              className="absolute inset-0 size-full object-cover object-center"
            />
            <div className="absolute inset-0 bg-linear-to-t from-header/90 via-header/10 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 p-6 text-white xl:p-8">
              <p className="text-xl font-bold xl:text-2xl">مهامك اليومية في مكان واحد</p>
              <p className="mt-1.5 text-sm text-white/80">استلم، سلّم، وتابع كل طلب بخطوات واضحة.</p>
            </div>
          </div>
        </aside>
      </div>
    </div>
  )
}
