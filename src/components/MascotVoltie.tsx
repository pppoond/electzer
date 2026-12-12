export type MascotMood = 'happy' | 'celebrate' | 'shocked' | 'thinking';

interface MascotVoltieProps {
  mood?: MascotMood;
  className?: string;
}

/**
 * Voltie — Electzer's cute minimal fantasy mascot (Electric Cloud-Spirit Fox)
 * Reacts dynamically to live circuit simulation states!
 */
export function MascotVoltie({ mood = 'happy', className = 'w-12 h-12' }: MascotVoltieProps) {
  const isShocked = mood === 'shocked';
  const isCelebrate = mood === 'celebrate';
  const isThinking = mood === 'thinking';

  return (
    <svg
      viewBox="0 0 80 80"
      className={`${className} shrink-0 select-none overflow-visible`}
      aria-label="Voltie Mascot"
    >
      <defs>
        <linearGradient id="voltieBody" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#e0f2fe" />
        </linearGradient>
        <linearGradient id="voltieEar" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fde047" />
          <stop offset="100%" stopColor="#fb923c" />
        </linearGradient>
        <linearGradient id="voltieSpark" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="100%" stopColor="#f59e0b" />
        </linearGradient>
      </defs>

      {/* Soft floating shadow */}
      <ellipse cx="40" cy="73" rx="18" ry="3.5" fill="#94a3b8" opacity="0.22" />

      <g className={isCelebrate ? 'voltie-bounce' : 'voltie-float'}>
        {/* Cute Lightning-Bolt Fantasy Tail */}
        <path
          d="M56 54 L67 45 L62 43 L71 32 L61 36 L65 39 L54 49 Z"
          fill="url(#voltieEar)"
          stroke="#475569"
          strokeWidth="2"
          strokeLinejoin="round"
        />

        {/* Fantasy Spark Antenna Sprout */}
        <path
          d="M40 22 Q41 14 45 11"
          fill="none"
          stroke="#475569"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <polygon
          points="46,4 42,11 46,11 43,17 51,9.5 47,9.5"
          fill={isShocked ? '#fb7185' : 'url(#voltieSpark)'}
          stroke="#475569"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />

        {/* Left & Right Fantasy Cloud-Fox Ears */}
        <path
          d="M22 30 L15 14 Q18 11 24 16 L31 23 Z"
          fill="url(#voltieBody)"
          stroke="#475569"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <path d="M18.5 17.5 L22.5 23 L19.5 24 Z" fill="url(#voltieEar)" />

        <path
          d="M58 30 L65 14 Q62 11 56 16 L49 23 Z"
          fill="url(#voltieBody)"
          stroke="#475569"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <path d="M61.5 17.5 L57.5 23 L60.5 24 Z" fill="url(#voltieEar)" />

        {/* Chubby Cloud-Spirit Body */}
        <path
          d="M18 46 C18 28 27 21 40 21 C53 21 62 28 62 46 C62 60 53 66 40 66 C27 66 18 60 18 46 Z"
          fill="url(#voltieBody)"
          stroke="#475569"
          strokeWidth="2.3"
        />

        {/* Cute Soft Belly Patch */}
        <ellipse cx="40" cy="54" rx="12" ry="8" fill="#bae6fd" opacity="0.45" />

        {/* Tiny Stubby Paws */}
        <ellipse cx="29" cy="64" rx="4.5" ry="3" fill="#ffffff" stroke="#475569" strokeWidth="2" />
        <ellipse cx="51" cy="64" rx="4.5" ry="3" fill="#ffffff" stroke="#475569" strokeWidth="2" />

        {/* Pastel Cheek Blushes */}
        <ellipse cx="25.5" cy="46.5" rx="4" ry="2.4" fill="#fda4af" opacity={isShocked ? 0.45 : 0.75} />
        <ellipse cx="54.5" cy="46.5" rx="4" ry="2.4" fill="#fda4af" opacity={isShocked ? 0.45 : 0.75} />

        {/* Eyes & Mouth by Mood */}
        {isCelebrate ? (
          <>
            {/* Happy sparkling crescent eyes */}
            <path d="M27 42 Q31 37 35 42" fill="none" stroke="#1e293b" strokeWidth="2.6" strokeLinecap="round" />
            <path d="M45 42 Q49 37 53 42" fill="none" stroke="#1e293b" strokeWidth="2.6" strokeLinecap="round" />
            {/* Joyful open smile */}
            <path d="M36 47 Q40 53 44 47 Z" fill="#fb7185" stroke="#1e293b" strokeWidth="1.8" strokeLinejoin="round" />
            {/* Celebration sparkles */}
            <path d="M12 26 L13.5 29 L16.5 30.5 L13.5 32 L12 35 L10.5 32 L7.5 30.5 L10.5 29 Z" fill="#facc15" />
            <path d="M68 20 L69 22.5 L71.5 23.5 L69 24.5 L68 27 L67 24.5 L64.5 23.5 L67 22.5 Z" fill="#38bdf8" />
          </>
        ) : isShocked ? (
          <>
            {/* Wide surprised O_O eyes */}
            <circle cx="31" cy="41.5" r="4.2" fill="#ffffff" stroke="#1e293b" strokeWidth="2.2" />
            <circle cx="31" cy="41.5" r="1.5" fill="#1e293b" />
            <circle cx="49" cy="41.5" r="4.2" fill="#ffffff" stroke="#1e293b" strokeWidth="2.2" />
            <circle cx="49" cy="41.5" r="1.5" fill="#1e293b" />
            {/* Wavy surprised mouth */}
            <ellipse cx="40" cy="49.5" rx="3" ry="3.6" fill="#fb7185" stroke="#1e293b" strokeWidth="1.8" />
            {/* Mini shock zigzags */}
            <path d="M10 38 L14 35 L11 33 L15 29" fill="none" stroke="#fb7185" strokeWidth="2" strokeLinecap="round" />
          </>
        ) : isThinking ? (
          <>
            {/* Curious dot eyes looking slightly up */}
            <circle cx="31" cy="41" r="3" fill="#1e293b" />
            <circle cx="32" cy="39.8" r="1" fill="#ffffff" />
            <circle cx="49" cy="41" r="3" fill="#1e293b" />
            <circle cx="50" cy="39.8" r="1" fill="#ffffff" />
            {/* Tiny "o" thinking mouth */}
            <path d="M38 48.5 Q40 47 42 48.5" fill="none" stroke="#1e293b" strokeWidth="2" strokeLinecap="round" />
            {/* Floating thinking dot */}
            <circle cx="64" cy="12" r="2.2" fill="#38bdf8" />
          </>
        ) : (
          <>
            {/* Cute glossy minimal eyes */}
            <circle cx="31" cy="41.5" r="3.2" fill="#1e293b" />
            <circle cx="30" cy="40.2" r="1.1" fill="#ffffff" />
            <circle cx="49" cy="41.5" r="3.2" fill="#1e293b" />
            <circle cx="48" cy="40.2" r="1.1" fill="#ffffff" />
            {/* Cute cat-like w smile */}
            <path
              d="M36 47.5 Q38 50 40 47.5 Q42 50 44 47.5"
              fill="none"
              stroke="#1e293b"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </>
        )}
      </g>
    </svg>
  );
}
