/**
 * The Kanz Toolz mark, inlined.
 *
 * Inlined rather than loaded as an image for two reasons: it is on every signed-in
 * screen, so it should cost no extra request, and the body colour has to change with
 * the surface behind it — the original artwork is dark slate, which disappears on the
 * navy app bar. `tone="light"` swaps only that fill; the orange stays.
 *
 * The viewBox is cropped to the artwork (the source canvas has empty margin), so the
 * mark can be sized by height alone.
 */
interface LogoProps {
  /** `light` for dark backgrounds, `dark` for light ones. */
  tone?: 'light' | 'dark'
  className?: string
}

export function Logo({ tone = 'light', className = 'h-9 w-auto' }: LogoProps) {
  const body = tone === 'light' ? '#f7f7ff' : '#2d3748'

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 36 290 182"
      fill="none"
      role="img"
      aria-label="كنز تولز"
      className={className}
    >
      <path
        d="M276 46C271 39 253 45 228 58C205 70 183 84 176 92C171 98 175 108 184 113C192 118 202 115 209 109L225 136C228 141 227 148 223 153L212 167C209 170 205 172 200 172H172C167 172 163 168 163 163V156C163 152 166 149 170 149H176C184 149 190 143 190 135C190 131 188 127 185 124L172 111C168 107 162 105 156 105H122C112 105 103 111 99 120L76 168C73 174 67 178 60 178H48C43 178 39 174 39 169C39 164 35 160 30 160H22C14 160 8 166 8 174V198C8 206 14 212 22 212H82C93 212 103 205 107 195L127 146C129 141 134 138 140 138H146L137 151C131 160 132 172 139 180L153 196C159 203 168 207 177 207H214C223 207 232 202 237 195L267 153C273 144 274 132 269 122L252 89L273 67C280 60 281 52 276 46Z"
        fill={body}
      />
      <polygon points="73,75 88,83.5 88,100.5 73,109 58,100.5 58,83.5" fill="#ff8b00" />
      <polygon points="142,57 157,65.5 157,82.5 142,91 127,82.5 127,65.5" fill="#ff8b00" />
      <g fill="#ff8b00" transform="translate(124, 180)">
        <path d="M8 2L31 11L28 17L19 14L9 31H1L12 11L5 8L8 2Z" />
        <path
          fillRule="evenodd"
          d="M36 14H48C51 14 53 16 52 19L48 27C47 30 44 31 41 31H29C26 31 24 29 25 26L29 18C30 15 33 14 36 14ZM36 19L33 26H41L44 19H36Z"
        />
        <path
          fillRule="evenodd"
          d="M61 14H73C76 14 78 16 77 19L73 27C72 30 69 31 66 31H54C51 31 49 29 50 26L54 18C55 15 58 14 61 14ZM61 19L58 26H66L69 19H61Z"
        />
        <path d="M84 14H92L86 26H96L94 31H76L84 14Z" />
        <path d="M104 14H123L121 19L108 26H119L117 31H98L100 26L113 19H102L104 14Z" />
      </g>
    </svg>
  )
}
