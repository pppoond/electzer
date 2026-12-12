import type { ComponentType } from '../types/circuit';

export function ComponentThumbnail({ type }: { type: ComponentType }) {
  switch (type) {
    case 'power_supply':
      return (
        <svg viewBox="0 0 48 48" className="w-10 h-10 shrink-0" aria-hidden="true">
          {/* Pins */}
          <rect x="15" y="34" width="3" height="10" rx="1.5" fill="#fb7185" />
          <rect x="30" y="34" width="3" height="10" rx="1.5" fill="#38bdf8" />
          {/* Module Body */}
          <rect x="7" y="10" width="34" height="26" rx="5" fill="#1e293b" stroke="#475569" strokeWidth="1.5" />
          {/* OLED Screen */}
          <rect x="11" y="14" width="21" height="14" rx="2.5" fill="#020617" />
          <text
            x="21.5"
            y="24"
            textAnchor="middle"
            fill="#38bdf8"
            fontSize="8.5"
            fontWeight="bold"
            fontFamily="JetBrains Mono, monospace"
          >
            5.0V
          </text>
          {/* Power LED */}
          <circle cx="36" cy="18" r="2.5" fill="#22c55e" />
          {/* + / - Labels */}
          <text x="16.5" y="34" textAnchor="middle" fill="#fda4af" fontSize="6.5" fontWeight="bold">+</text>
          <text x="31.5" y="34" textAnchor="middle" fill="#7dd3fc" fontSize="6.5" fontWeight="bold">−</text>
        </svg>
      );

    case 'resistor':
      return (
        <svg viewBox="0 0 48 48" className="w-10 h-10 shrink-0" aria-hidden="true">
          {/* Bent metallic leads */}
          <path d="M7 36 V24 H13 M41 36 V24 H35" fill="none" stroke="#94a3b8" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
          {/* Ceramic Body */}
          <rect x="12" y="17.5" width="24" height="13" rx="5.5" fill="#deb887" stroke="#b0895a" strokeWidth="1.2" />
          {/* 4-Band Color Code (220 Ohm: Red, Red, Brown, Gold) */}
          <rect x="16.5" y="18" width="2.6" height="12" fill="#dc2626" />
          <rect x="21" y="18" width="2.6" height="12" fill="#dc2626" />
          <rect x="25.5" y="18" width="2.6" height="12" fill="#7c2d12" />
          <rect x="30.5" y="18" width="2.4" height="12" fill="#d4af37" />
          {/* Gloss highlight */}
          <rect x="15" y="19.5" width="18" height="2" rx="1" fill="#ffffff" opacity="0.35" />
        </svg>
      );

    case 'led':
      return (
        <svg viewBox="0 0 48 48" className="w-10 h-10 shrink-0" aria-hidden="true">
          {/* Glow */}
          <circle cx="24" cy="18" r="13" fill="#ef4444" opacity="0.16" />
          {/* Legs: Anode (+) longer on left, Cathode (-) shorter on right */}
          <rect x="19" y="29" width="2.4" height="14" rx="1.2" fill="#94a3b8" />
          <rect x="26.6" y="29" width="2.4" height="11" rx="1.2" fill="#94a3b8" />
          {/* Dome */}
          <path d="M15 27 V17 A9 9 0 0 1 33 17 V27 Z" fill="#ef4444" stroke="#dc2626" strokeWidth="1.2" />
          {/* Base Collar */}
          <rect x="13" y="26" width="22" height="4" rx="1.5" fill="#dc2626" />
          {/* Gloss highlight */}
          <path d="M18.5 16 A5.5 5.5 0 0 1 23 11.5" fill="none" stroke="#fecaca" strokeWidth="2.2" strokeLinecap="round" />
          <text x="15" y="42" fill="#fb7185" fontSize="7" fontWeight="bold">+</text>
          <text x="31" y="40" fill="#94a3b8" fontSize="7" fontWeight="bold">−</text>
        </svg>
      );

    case 'button':
      return (
        <svg viewBox="0 0 48 48" className="w-10 h-10 shrink-0" aria-hidden="true">
          {/* Legs */}
          <rect x="12" y="34" width="3" height="8" rx="1.2" fill="#94a3b8" />
          <rect x="33" y="34" width="3" height="8" rx="1.2" fill="#94a3b8" />
          {/* Housing */}
          <rect x="10" y="13" width="28" height="23" rx="4" fill="#334155" stroke="#64748b" strokeWidth="1.5" />
          {/* Metal Plate */}
          <rect x="13" y="16" width="22" height="17" rx="2.5" fill="#cbd5e1" />
          {/* Corner rivets */}
          <circle cx="15.5" cy="18.5" r="1.2" fill="#475569" />
          <circle cx="32.5" cy="18.5" r="1.2" fill="#475569" />
          <circle cx="15.5" cy="30.5" r="1.2" fill="#475569" />
          <circle cx="32.5" cy="30.5" r="1.2" fill="#475569" />
          {/* Red tactile plunger */}
          <circle cx="24" cy="24.5" r="6" fill="#ef4444" stroke="#b91c1c" strokeWidth="1.2" />
          <circle cx="22.3" cy="22.8" r="1.8" fill="#fca5a5" opacity="0.7" />
        </svg>
      );

    case 'switch':
      return (
        <svg viewBox="0 0 48 48" className="w-10 h-10 shrink-0" aria-hidden="true">
          {/* Pins */}
          <rect x="13" y="33" width="3" height="9" rx="1.2" fill="#94a3b8" />
          <rect x="32" y="33" width="3" height="9" rx="1.2" fill="#94a3b8" />
          {/* Switch Body */}
          <rect x="8" y="20" width="32" height="14" rx="4" fill="#1e293b" stroke="#475569" strokeWidth="1.5" />
          {/* Track */}
          <rect x="13" y="24" width="22" height="6" rx="3" fill="#0f172a" />
          {/* Sliding Knob */}
          <rect x="24" y="13" width="9" height="15" rx="2.5" fill="#38bdf8" stroke="#0284c7" strokeWidth="1.2" />
          <line x1="27" y1="16" x2="27" y2="25" stroke="#bae6fd" strokeWidth="1.2" />
          <line x1="30" y1="16" x2="30" y2="25" stroke="#bae6fd" strokeWidth="1.2" />
        </svg>
      );

    case 'potentiometer':
      return (
        <svg viewBox="0 0 48 48" className="w-10 h-10 shrink-0" aria-hidden="true">
          {/* 3 Pins */}
          <rect x="14" y="34" width="2.6" height="9" rx="1.2" fill="#94a3b8" />
          <rect x="22.7" y="34" width="2.6" height="9" rx="1.2" fill="#94a3b8" />
          <rect x="31.4" y="34" width="2.6" height="9" rx="1.2" fill="#94a3b8" />
          {/* Blue Trimpot Body */}
          <rect x="9" y="11" width="30" height="24" rx="5" fill="#2563eb" stroke="#1d4ed8" strokeWidth="1.4" />
          {/* White Rotary Dial */}
          <circle cx="24" cy="23" r="8.5" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1.2" />
          {/* Indicator Groove */}
          <path d="M24 23 L29 17.5" stroke="#0284c7" strokeWidth="2.6" strokeLinecap="round" />
          <circle cx="24" cy="23" r="2" fill="#38bdf8" />
        </svg>
      );

    case 'capacitor':
      return (
        <svg viewBox="0 0 48 48" className="w-10 h-10 shrink-0" aria-hidden="true">
          {/* Legs */}
          <rect x="18.5" y="33" width="2.4" height="10" rx="1.2" fill="#94a3b8" />
          <rect x="27" y="33" width="2.4" height="8" rx="1.2" fill="#94a3b8" />
          {/* Electrolytic Cylinder */}
          <rect x="14" y="11" width="20" height="23" rx="4" fill="#1e40af" stroke="#1d4ed8" strokeWidth="1.2" />
          {/* Silver Top Cap */}
          <ellipse cx="24" cy="12" rx="10" ry="3.2" fill="#cbd5e1" stroke="#94a3b8" strokeWidth="1" />
          {/* White Cathode (-) Stripe */}
          <rect x="28" y="14" width="5" height="19" rx="1" fill="#e2e8f0" />
          <text x="30.5" y="26" textAnchor="middle" fill="#1e3a8a" fontSize="8" fontWeight="bold">−</text>
        </svg>
      );

    case 'npn_transistor':
      return (
        <svg viewBox="0 0 48 48" className="w-10 h-10 shrink-0" aria-hidden="true">
          {/* 3 Legs (E B C) */}
          <path d="M18 28 L14 41" stroke="#94a3b8" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M24 28 V41" stroke="#94a3b8" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M30 28 L34 41" stroke="#94a3b8" strokeWidth="2.4" strokeLinecap="round" />
          {/* TO-92 Black Package */}
          <path d="M13 28 V14 Q24 9 35 14 V28 Z" fill="#1e293b" stroke="#475569" strokeWidth="1.4" />
          <text x="24" y="21" textAnchor="middle" fill="#cbd5e1" fontSize="6" fontFamily="JetBrains Mono, monospace">
            2N2222
          </text>
          <text x="14" y="46.5" textAnchor="middle" fill="#64748b" fontSize="6" fontFamily="JetBrains Mono, monospace">E</text>
          <text x="24" y="46.5" textAnchor="middle" fill="#38bdf8" fontSize="6" fontFamily="JetBrains Mono, monospace">B</text>
          <text x="34" y="46.5" textAnchor="middle" fill="#64748b" fontSize="6" fontFamily="JetBrains Mono, monospace">C</text>
        </svg>
      );

    case 'buzzer':
      return (
        <svg viewBox="0 0 48 48" className="w-10 h-10 shrink-0" aria-hidden="true">
          {/* Pins */}
          <rect x="16" y="34" width="2.6" height="9" rx="1.2" fill="#fb7185" />
          <rect x="29.4" y="34" width="2.6" height="9" rx="1.2" fill="#38bdf8" />
          {/* Cylindrical Piezo Housing */}
          <circle cx="24" cy="23" r="13" fill="#1e293b" stroke="#475569" strokeWidth="1.5" />
          {/* Brass Sound Aperture */}
          <circle cx="24" cy="23" r="4" fill="#ca8a04" stroke="#fde047" strokeWidth="1" />
          {/* Sound Wave Arcs */}
          <path d="M38 17 Q42 23 38 29" fill="none" stroke="#38bdf8" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M41.5 14 Q46.5 23 41.5 32" fill="none" stroke="#38bdf8" strokeWidth="1.4" strokeLinecap="round" opacity="0.6" />
          {/* + mark */}
          <text x="16" y="20" fill="#f87171" fontSize="7.5" fontWeight="bold">+</text>
        </svg>
      );
  }
}
