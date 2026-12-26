import type { SVGProps } from "react";

type ArtProps = SVGProps<SVGSVGElement>;

const INK = "#3B2B4E";

/** Tilted whiteboard with a cat doodle, pencil, prompt chip and sparkles. */
export function SketchbookIllustration(props: ArtProps) {
  return (
    <svg viewBox="0 0 320 270" fill="none" aria-hidden="true" {...props}>
      <ellipse cx="160" cy="238" rx="92" ry="11" fill="#E8E2D5" opacity=".7" />
      <g transform="rotate(-4 160 135)">
        <rect
          x="46"
          y="42"
          width="228"
          height="170"
          rx="18"
          fill="#F3EDFA"
          stroke={INK}
          strokeWidth="3.2"
        />
        <rect
          x="52"
          y="48"
          width="216"
          height="158"
          rx="14"
          fill="#fff"
          stroke={INK}
          strokeWidth="3"
        />
        <circle cx="71" cy="66" r="4" fill="#F46B6B" />
        <circle cx="84" cy="66" r="4" fill="#F7C948" />
        <circle cx="97" cy="66" r="4" fill="#00A86B" />
        <rect
          x="172"
          y="57"
          width="80"
          height="19"
          rx="9.5"
          fill="#FBF2DC"
          stroke="#E5C88B"
          strokeWidth="1.6"
        />
        <text
          x="212"
          y="70"
          textAnchor="middle"
          fill="#6B38A8"
          fontSize="9.5"
          fontWeight="700"
          style={{ fontFamily: "var(--font-playpen), system-ui, sans-serif" }}
        >
          DOODLE: CAT
        </text>
        <path
          d="M72 162c10-16 22 10 32-6s22 18 30 8"
          stroke="#6B38A8"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <path
          d="M188 175c14-12 26 9 40-7 8-8 14 2 20-2"
          stroke="#00A86B"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        {/* Smiling cat face doodle */}
        <g transform="translate(115 86)">
          <path d="M14 28 10 6l22 12Z" fill="#FFF7E6" stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
          <path d="M76 28 80 6 58 18Z" fill="#FFF7E6" stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
          <path d="M16 22 14 12l11 6Z" fill="#F7B7C4" />
          <path d="M74 22 76 12l-11 6Z" fill="#F7B7C4" />
          <ellipse cx="45" cy="40" rx="36" ry="28" fill="#fff" stroke={INK} strokeWidth="2.8" />
          <path d="M40 14l2 9" stroke="#C49A6C" strokeWidth="2.6" strokeLinecap="round" />
          <path d="M49 14l-1 9" stroke="#C49A6C" strokeWidth="2.6" strokeLinecap="round" />
          <circle cx="32" cy="37" r="3.2" fill={INK} />
          <circle cx="58" cy="37" r="3.2" fill={INK} />
          <ellipse cx="22" cy="44" rx="5" ry="3" fill="#FFD1DC" />
          <ellipse cx="68" cy="44" rx="5" ry="3" fill="#FFD1DC" />
          <path d="M45 41l-2 2.5h4Z" fill="#F46B6B" />
          <path d="M38 46q7 7 14 0" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />
          <path d="M6 39l11 2M8 47l9-2" stroke={INK} strokeWidth="2" strokeLinecap="round" />
          <path d="M84 39l-11 2m9 6-9-2" stroke={INK} strokeWidth="2" strokeLinecap="round" />
        </g>
        {/* Floating pencil */}
        <g transform="translate(218 92) rotate(32)">
          <rect x="0" y="0" width="16" height="12" rx="3" fill="#F48FB1" stroke={INK} strokeWidth="2.5" />
          <rect x="0" y="10" width="16" height="7" fill="#D6D3D1" stroke={INK} strokeWidth="2.3" />
          <rect x="0" y="17" width="16" height="52" fill="#F6B93B" stroke={INK} strokeWidth="2.5" />
          <polygon points="0,69 16,69 8,85" fill="#FDE3A7" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
          <polygon points="5.5,79 10.5,79 8,85" fill={INK} />
        </g>
      </g>
      {/* Sparkles and playful dots */}
      <path d="M276 42l3.5 10.5L290 56l-10.5 3.5L276 70l-3.5-10.5L262 56l10.5-3.5Z" fill="#F7C948" stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M36 96l2.5 7.5 7.5 2.5-7.5 2.5L36 116l-2.5-7.5L26 106l7.5-2.5Z" fill="#F7C948" stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M292 178l2 6 6 2-6 2-2 6-2-6-6-2 6-2Z" fill="#6B38A8" opacity=".75" />
      <circle cx="52" cy="40" r="4" fill="#00A86B" opacity=".8" />
      <circle cx="28" cy="186" r="3.5" fill="#6B38A8" opacity=".55" />
      <circle cx="256" cy="222" r="4" fill="#F7C948" />
    </svg>
  );
}

/** A pencil mid-scribble, used for empty states and room entry statuses. */
export function PencilDoodle(props: ArtProps) {
  return (
    <svg viewBox="0 0 160 110" fill="none" aria-hidden="true" {...props}>
      <ellipse cx="80" cy="100" rx="56" ry="5" fill="#6B38A8" opacity=".1" />
      <path
        d="M14 84c22-30 38 6 58-16s34-2 48-18"
        stroke="#6B38A8"
        strokeWidth="5"
        strokeLinecap="round"
      />
      <g transform="rotate(40 128 38)">
        <rect
          x="106"
          y="32"
          width="40"
          height="10"
          rx="2"
          fill="#F6B93B"
          stroke="#C59631"
          strokeWidth="1.5"
        />
        <path
          d="m146 32 10 5-10 5Z"
          fill="#FDE3A7"
          stroke="#C59631"
          strokeWidth="1.5"
        />
        <rect x="99" y="32" width="8" height="10" rx="2" fill="#F48FB1" />
      </g>
      <path
        d="m24 28 2.5 6 6 2.5-6 2.5-2.5 6-2.5-6-6-2.5 6-2.5Z"
        fill="#6B38A8"
      />
    </svg>
  );
}