export function Bottle() {
  return (
    <svg
      viewBox="0 0 100 260"
      fill="none"
      aria-hidden="true"
      className="bottle-art"
    >
      <defs>
        <linearGradient
          id="glass"
          x1="15"
          y1="120"
          x2="90"
          y2="120"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#224e43" />
          <stop offset=".25" stopColor="#77b79b" />
          <stop offset=".48" stopColor="#b2ddbd" />
          <stop offset=".65" stopColor="#4d9877" />
          <stop offset="1" stopColor="#173b32" />
        </linearGradient>
        <linearGradient id="cap" x1="36" x2="64">
          <stop stopColor="#c3a25e" />
          <stop offset=".5" stopColor="#f5dc97" />
          <stop offset="1" stopColor="#9f7d38" />
        </linearGradient>
      </defs>
      <path
        d="M37 25h26v53c0 14 23 28 23 46v110c0 10-7 15-16 15H30c-9 0-16-5-16-15V124c0-18 23-32 23-46V25Z"
        fill="url(#glass)"
        stroke="#a9d4b2"
        strokeWidth="1.5"
      />
      <path
        d="M27 130v98c0 5 3 8 7 8M43 45v35c0 17-17 31-17 43"
        stroke="#dcf6d1"
        strokeOpacity=".5"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <rect x="34" y="14" width="32" height="23" rx="4" fill="url(#cap)" />
      <path
        d="M39 18v14m6-14v14m6-14v14m6-14v14m6-14v14"
        stroke="#977837"
        strokeOpacity=".5"
      />
      <rect x="19" y="136" width="62" height="68" rx="3" fill="#eee9d3" />
      <rect
        x="24"
        y="141"
        width="52"
        height="58"
        rx="1"
        stroke="#9b9b78"
        strokeWidth=".6"
      />
      <path d="m50 148 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z" fill="#386c50" />
      <text
        x="50"
        y="180"
        textAnchor="middle"
        fill="#254a3a"
        fontSize="10"
        fontFamily="Georgia,serif"
        fontWeight="700"
      >
        YOUR
      </text>
      <text
        x="50"
        y="192"
        textAnchor="middle"
        fill="#254a3a"
        fontSize="10"
        fontFamily="Georgia,serif"
        fontWeight="700"
      >
        TURN
      </text>
    </svg>
  );
}
