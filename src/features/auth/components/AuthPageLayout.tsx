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
          Desktop: the photo fills the whole side panel, from under the header to the
          bottom of the page, so it reads as a deliberate half of the layout instead of a
          small picture floating in empty space. A navy gradient from the bottom carries a
          short line of text and blends the photo into the brand colour.
        */}
        <aside
          aria-hidden="true"
          className="relative hidden min-h-[34rem] overflow-hidden rounded-3xl bg-header shadow-lg shadow-header/20 lg:block"
        >
          <BrandImage
            name={hero}
            eager
            sizes="50vw"
            className="absolute inset-0 size-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-linear-to-t from-header/90 via-header/10 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 p-8 text-white xl:p-10">
            <p className="text-2xl font-bold xl:text-3xl">مهامك اليومية في مكان واحد</p>
            <p className="mt-2 text-sm text-white/80">استلم، سلّم، وتابع كل طلب بخطوات واضحة.</p>
          </div>
        </aside>
      </div>
    </div>
  )
}
