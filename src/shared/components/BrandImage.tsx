import bag480 from '../assets/brand/bag-480.webp'
import bag960 from '../assets/brand/bag-960.webp'
import helmet480 from '../assets/brand/helmet-480.webp'
import helmet960 from '../assets/brand/helmet-960.webp'
import jacket480 from '../assets/brand/jacket-480.webp'
import jacket960 from '../assets/brand/jacket-960.webp'

/**
 * The Kanz Toolz brand photographs: the tool bag, the safety helmet and the work
 * jacket, each carrying the logo.
 *
 * Every photo ships in two widths and the browser picks one from `sizes`, so a phone
 * downloads a ~13 KB file and a desktop ~35 KB one — the originals were over 1 MB
 * each. Width and height are set so the page does not jump as the image arrives, and
 * the image is decorative (`alt=""`): the surrounding text carries the meaning.
 */
const IMAGES = {
  bag: { small: bag480, large: bag960, width: 960, height: 640 },
  helmet: { small: helmet480, large: helmet960, width: 960, height: 720 },
  jacket: { small: jacket480, large: jacket960, width: 960, height: 640 },
} as const

export type BrandImageName = keyof typeof IMAGES

interface BrandImageProps {
  name: BrandImageName
  className?: string
  /** The `sizes` hint: how wide the image is laid out at each breakpoint. */
  sizes?: string
  /** Set for an image visible on first paint; everything else loads lazily. */
  eager?: boolean
}

export function BrandImage({
  name,
  className = '',
  sizes = '(min-width: 1024px) 50vw, 100vw',
  eager = false,
}: BrandImageProps) {
  const image = IMAGES[name]

  return (
    <img
      src={image.large}
      srcSet={`${image.small} 480w, ${image.large} 960w`}
      sizes={sizes}
      width={image.width}
      height={image.height}
      alt=""
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      className={className}
    />
  )
}
