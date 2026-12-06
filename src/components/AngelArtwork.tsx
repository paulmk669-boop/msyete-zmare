import { useId } from 'react';

export function PdfCoverLogo({
  className = 'w-10 h-10',
  variant = 'full',
}: {
  className?: string;
  variant?: 'full' | 'compact';
}) {
  const uid = useId().replace(/:/g, '');
  const bgId = `crestBg-${uid}`;
  const goldId = `crestGold-${uid}`;

  return (
    <svg
      viewBox="0 0 512 512"
      className={className}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="ምሴተ ዝማሬ — የተክለ ሥላሴ ሰንበት ትምህርት ቤት አርማ"
    >
      <defs>
        <linearGradient id={bgId} x1="256" y1="0" x2="256" y2="512" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#4B0918" />
          <stop offset="58%" stopColor="#350610" />
          <stop offset="100%" stopColor="#210308" />
        </linearGradient>
        <linearGradient id={goldId} x1="120" y1="40" x2="392" y2="472" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FCE6A2" />
          <stop offset="50%" stopColor="#E1B246" />
          <stop offset="100%" stopColor="#B88322" />
        </linearGradient>
      </defs>

      {/* Rounded Burgundy Crest matching PDF Page 1, 3, 51 */}
      <rect
        x="12"
        y="12"
        width="488"
        height="488"
        rx="88"
        fill={`url(#${bgId})`}
        stroke={`url(#${goldId})`}
        strokeWidth="12"
      />
      <rect
        x="28"
        y="28"
        width="456"
        height="456"
        rx="72"
        stroke="#E7BC52"
        strokeOpacity="0.35"
        strokeWidth="2.5"
      />

      {/* Corner 4-Point Stars */}
      {variant === 'full' && (
        <>
          <path
            d="M80 70 L84 82 L96 86 L84 90 L80 102 L76 90 L64 86 L76 82 Z"
            fill="#F8DC88"
            opacity="0.88"
          />
          <path
            d="M432 70 L436 82 L448 86 L436 90 L432 102 L428 90 L416 86 L428 82 Z"
            fill="#F8DC88"
            opacity="0.88"
          />
        </>
      )}

      {/* Top Church Cross & Dome with ሥ ላ ሴ Arches */}
      <path d="M256 36 V72 M242 50 H270" stroke="#FCE6A2" strokeWidth="8" strokeLinecap="round" />
      <path
        d="M226 102 C226 82, 239 70, 256 70 C273 70, 286 82, 286 102 Z"
        fill={`url(#${goldId})`}
      />
      <rect x="192" y="102" width="128" height="58" rx="18" fill={`url(#${goldId})`} />
      <path d="M204 160 V126 C204 117, 224 117, 224 126 V160 Z" fill="#350610" />
      <path d="M245 160 V123 C245 114, 267 114, 267 123 V160 Z" fill="#350610" />
      <path d="M288 160 V126 C288 117, 308 117, 308 126 V160 Z" fill="#350610" />
      {variant === 'full' && (
        <>
          <text
            x="214"
            y="147"
            textAnchor="middle"
            fill="#FCE6A2"
            fontSize="18"
            fontWeight="700"
            fontFamily="Noto Serif Ethiopic, serif"
          >
            ሥ
          </text>
          <text
            x="256"
            y="146"
            textAnchor="middle"
            fill="#FCE6A2"
            fontSize="18"
            fontWeight="700"
            fontFamily="Noto Serif Ethiopic, serif"
          >
            ላ
          </text>
          <text
            x="298"
            y="147"
            textAnchor="middle"
            fill="#FCE6A2"
            fontSize="18"
            fontWeight="700"
            fontFamily="Noto Serif Ethiopic, serif"
          >
            ሴ
          </text>
        </>
      )}

      {/* Flanking Gold Trumpet Angels */}
      <g fill={`url(#${goldId})`}>
        <circle cx="98" cy="186" r="14" />
        <path d="M90 198 C68 178, 44 184, 42 204 C54 206, 66 204, 74 210 C56 218, 48 232, 54 244 C70 240, 82 230, 92 218 Z" />
        <path d="M92 204 L110 204 L118 286 C104 292, 86 290, 78 284 Z" />
        <path d="M108 206 L152 176 L156 184 L112 214 Z" />
      </g>
      <g fill={`url(#${goldId})`} transform="translate(512,0) scale(-1,1)">
        <circle cx="98" cy="186" r="14" />
        <path d="M90 198 C68 178, 44 184, 42 204 C54 206, 66 204, 74 210 C56 218, 48 232, 54 244 C70 240, 82 230, 92 218 Z" />
        <path d="M92 204 L110 204 L118 286 C104 292, 86 290, 78 284 Z" />
        <path d="M108 206 L152 176 L156 184 L112 214 Z" />
      </g>

      {/* Main Stacked Title: ምሴተ / ዝማሬ */}
      <text
        x="256"
        y={variant === 'compact' ? '262' : '244'}
        textAnchor="middle"
        fill="#FCE6A2"
        fontSize={variant === 'compact' ? '82' : '68'}
        fontWeight="700"
        fontFamily="Noto Serif Ethiopic, Noto Sans Ethiopic, serif"
      >
        ምሴተ
      </text>
      <text
        x="256"
        y={variant === 'compact' ? '348' : '318'}
        textAnchor="middle"
        fill="#E8BA4E"
        fontSize={variant === 'compact' ? '82' : '68'}
        fontWeight="700"
        fontFamily="Noto Serif Ethiopic, Noto Sans Ethiopic, serif"
      >
        ዝማሬ
      </text>

      {/* Olive Garland & Sprout */}
      <path d="M256 378 C228 388, 174 376, 146 348" stroke="#E1B246" strokeWidth="5" strokeLinecap="round" />
      <path d="M256 378 C284 388, 338 376, 366 348" stroke="#E1B246" strokeWidth="5" strokeLinecap="round" />
      <path
        d="M256 378 V356 M256 366 C244 360, 240 350, 248 346 C252 348, 255 354, 256 360 C257 354, 260 348, 264 346 C272 350, 268 360, 256 366 Z"
        stroke="#FCE6A2"
        strokeWidth="3"
        fill="#FCE6A2"
      />

      {variant === 'full' && (
        <>
          <ellipse cx="186" cy="370" rx="9" ry="5" transform="rotate(-24 186 370)" fill="#E1B246" />
          <ellipse cx="218" cy="378" rx="9" ry="5" transform="rotate(-12 218 378)" fill="#E1B246" />
          <ellipse cx="326" cy="370" rx="9" ry="5" transform="rotate(24 326 370)" fill="#E1B246" />
          <ellipse cx="294" cy="378" rx="9" ry="5" transform="rotate(12 294 378)" fill="#E1B246" />
          <text
            x="256"
            y="430"
            textAnchor="middle"
            fill="#FCE6A2"
            fontSize="34"
            fontWeight="700"
            fontFamily="Noto Serif Ethiopic, Noto Sans Ethiopic, serif"
          >
            ተክለ ሥላሴ
          </text>
          <text
            x="256"
            y="464"
            textAnchor="middle"
            fill="#E1B246"
            fontSize="22"
            fontWeight="600"
            fontFamily="Noto Sans Ethiopic, sans-serif"
          >
            ሰንበት ትምህርት ቤት
          </text>
        </>
      )}
    </svg>
  );
}

export function FlyingAngelLeft({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 180 210"
      className={className}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      {/* Halo */}
      <circle cx="98" cy="40" r="16" stroke="#E7BC52" strokeWidth="3.5" />
      <circle cx="98" cy="40" r="8.5" fill="#E7BC52" />

      {/* Outer & Inner Spread Wings */}
      <path
        d="M84 74 C54 50, 20 56, 12 80 C26 84, 38 82, 48 88 C26 94, 16 108, 18 122 C36 122, 54 114, 68 104 C50 118, 38 134, 42 146 C60 140, 74 126, 86 112 Z"
        fill="url(#angelGoldLeft)"
      />

      {/* Robe */}
      <path
        d="M90 62 L114 62 L126 168 C110 174, 88 174, 72 166 Z"
        fill="url(#angelGoldLeft)"
      />

      {/* Raised Arm & Ceremonial Trumpet */}
      <path
        d="M108 72 L132 54 L138 60 L114 82 Z"
        fill="#E7BC52"
      />
      <path
        d="M114 48 L168 16 L172 28 L118 54 Z"
        fill="#F6D57A"
      />
      <ellipse cx="170" cy="22" rx="4" ry="8" transform="rotate(-28 170 22)" fill="#F9E39D" />

      {/* Light Rays */}
      <path d="M174 12 L180 6" stroke="#F6D57A" strokeWidth="2" strokeLinecap="round" />
      <path d="M176 22 L184 22" stroke="#F6D57A" strokeWidth="2" strokeLinecap="round" />
      <defs>
        <linearGradient id="angelGoldLeft" x1="12" y1="30" x2="126" y2="174" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F6D57A" />
          <stop offset="55%" stopColor="#D6A238" />
          <stop offset="100%" stopColor="#A6761B" />
        </linearGradient>
      </defs>
    </svg>
  );
}

export function FlyingAngelRight({ className = '' }: { className?: string }) {
  return (
    <div className={`scale-x-[-1] ${className}`} aria-hidden="true">
      <FlyingAngelLeft className="w-full h-full" />
    </div>
  );
}

export function ChariotArchFrame({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative flex flex-col items-center">
      {/* Top Church Cross & Dome Canopy (ሰረገላ ጣሪያ) */}
      <svg
        viewBox="0 0 280 96"
        className="w-44 sm:w-72 h-auto -mb-2 sm:-mb-3 relative z-10 drop-shadow-md"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <path d="M140 6 V32 M129 16 H151" stroke="#F6D57A" strokeWidth="4.5" strokeLinecap="round" />
        <path
          d="M84 74 C84 44, 108 26, 140 26 C172 26, 196 44, 196 74 Z"
          fill="url(#domeGold)"
        />
        <path
          d="M44 92 C60 72, 95 66, 140 66 C185 66, 220 72, 236 92"
          stroke="#E7BC52"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        <text
          x="140"
          y="60"
          textAnchor="middle"
          fill="#3D0814"
          fontSize="16"
          fontWeight="700"
          fontFamily="Noto Serif Ethiopic, serif"
        >
          ሥ ላ ሴ
        </text>
        <defs>
          <linearGradient id="domeGold" x1="84" y1="26" x2="196" y2="74" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#F9E39D" />
            <stop offset="100%" stopColor="#C8932B" />
          </linearGradient>
        </defs>
      </svg>

      {/* Chariot Body with Spinning Wheels on Left & Right */}
      <div className="relative flex items-center justify-center">
        {/* Left Chariot Wheel */}
        <svg
          viewBox="0 0 64 64"
          className="w-8 h-8 sm:w-14 sm:h-14 -mr-2.5 sm:-mr-3 z-10 animate-wheel-spin shrink-0"
          fill="none"
          aria-hidden="true"
        >
          <circle cx="32" cy="32" r="27" stroke="#E7BC52" strokeWidth="4" fill="#2A060E" />
          <circle cx="32" cy="32" r="7" fill="#F6D57A" />
          <path
            d="M32 5 V59 M5 32 H59 M13 13 L51 51 M51 13 L13 51"
            stroke="#D6A238"
            strokeWidth="2.5"
          />
        </svg>

        {/* Central Chariot Crest Frame */}
        <div className="relative z-20 p-1.5 sm:p-2 rounded-[26px] sm:rounded-[34px] border-2 border-[#E7BC52]/85 bg-gradient-to-b from-[#4B0B1A] to-[#26040C] shadow-[0_18px_50px_rgba(0,0,0,0.6)]">
          {children}
        </div>

        {/* Right Chariot Wheel */}
        <svg
          viewBox="0 0 64 64"
          className="w-8 h-8 sm:w-14 sm:h-14 -ml-2.5 sm:-ml-3 z-10 animate-wheel-spin shrink-0"
          fill="none"
          aria-hidden="true"
        >
          <circle cx="32" cy="32" r="27" stroke="#E7BC52" strokeWidth="4" fill="#2A060E" />
          <circle cx="32" cy="32" r="7" fill="#F6D57A" />
          <path
            d="M32 5 V59 M5 32 H59 M13 13 L51 51 M51 13 L13 51"
            stroke="#D6A238"
            strokeWidth="2.5"
          />
        </svg>
      </div>

      {/* Chariot Base Beam */}
      <div className="w-36 sm:w-56 h-1.5 mt-2 rounded-full bg-gradient-to-r from-transparent via-[#E7BC52] to-transparent" />
    </div>
  );
}
