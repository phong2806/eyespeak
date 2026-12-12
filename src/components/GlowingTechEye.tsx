export function GlowingTechEye() {
  return (
    <div className="relative mx-auto flex h-44 w-44 items-center justify-center sm:h-52 sm:w-52 xl:h-64 xl:w-64">
      {/* Ambient glowing aura */}
      <div
        className="animate-eye-glow absolute inset-2 rounded-full blur-2xl"
        style={{
          background:
            'radial-gradient(circle, rgba(0,194,255,0.42) 0%, rgba(18,110,189,0.24) 48%, rgba(19,166,123,0.08) 78%, transparent 100%)',
        }}
      />

      {/* Tech Eye SVG */}
      <svg
        viewBox="0 0 320 320"
        className="relative z-10 h-full w-full drop-shadow-[0_14px_32px_rgba(18,110,189,0.28)]"
        aria-label="Biểu tượng con mắt công nghệ EyeSpeak AI"
      >
        <defs>
          <radialGradient id="eyeCoreBg" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#126EBD" stopOpacity="0.24" />
            <stop offset="70%" stopColor="#0B1F3A" stopOpacity="0.94" />
            <stop offset="100%" stopColor="#071529" stopOpacity="0.98" />
          </radialGradient>

          <linearGradient id="eyeLidStroke" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#00C2FF" />
            <stop offset="50%" stopColor="#126EBD" />
            <stop offset="100%" stopColor="#13A67B" />
          </linearGradient>

          <radialGradient id="irisGrad" cx="48%" cy="45%" r="55%">
            <stop offset="0%" stopColor="#7AE7FF" />
            <stop offset="35%" stopColor="#00C2FF" />
            <stop offset="72%" stopColor="#126EBD" />
            <stop offset="100%" stopColor="#0B1F3A" />
          </radialGradient>

          <linearGradient id="scanLineGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#00C2FF" stopOpacity="0" />
            <stop offset="50%" stopColor="#00C2FF" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#13A67B" stopOpacity="0" />
          </linearGradient>

          <clipPath id="eyeOpeningClip">
            <path d="M 42 160 Q 160 72 278 160 Q 160 248 42 160 Z" />
          </clipPath>
        </defs>

        {/* Outer calibration HUD ring */}
        <g className="animate-orbit-slow">
          <circle
            cx="160"
            cy="160"
            r="142"
            fill="none"
            stroke="#126EBD"
            strokeOpacity="0.22"
            strokeWidth="1.5"
            strokeDasharray="6 10"
          />
          <circle cx="160" cy="18" r="4" fill="#00C2FF" />
          <circle cx="302" cy="160" r="3.5" fill="#13A67B" />
          <circle cx="160" cy="302" r="4" fill="#126EBD" />
          <circle cx="18" cy="160" r="3.5" fill="#00C2FF" />
        </g>

        {/* Counter-rotating precision ring */}
        <g className="animate-orbit-reverse">
          <circle
            cx="160"
            cy="160"
            r="122"
            fill="none"
            stroke="#00C2FF"
            strokeOpacity="0.35"
            strokeWidth="1.5"
            strokeDasharray="24 16 6 16"
          />
        </g>

        {/* Dark circular badge backdrop */}
        <circle
          cx="160"
          cy="160"
          r="108"
          fill="url(#eyeCoreBg)"
          stroke="url(#eyeLidStroke)"
          strokeOpacity="0.35"
          strokeWidth="1.5"
        />

        {/* Sclera / Eye Contour */}
        <path
          d="M 42 160 Q 160 72 278 160 Q 160 248 42 160 Z"
          fill="#0E294B"
          stroke="url(#eyeLidStroke)"
          strokeWidth="3.5"
        />

        {/* Inside Eye Clipped Region */}
        <g clipPath="url(#eyeOpeningClip)">
          {/* Subtle grid inside eye */}
          <line x1="40" y1="160" x2="280" y2="160" stroke="#00C2FF" strokeOpacity="0.14" strokeWidth="1" />
          <line x1="160" y1="70" x2="160" y2="250" stroke="#00C2FF" strokeOpacity="0.14" strokeWidth="1" />

          {/* Moving Iris + Pupil */}
          <g className="animate-pupil-track">
            {/* Outer Iris Halo */}
            <circle cx="160" cy="160" r="52" fill="#00C2FF" fillOpacity="0.16" />

            {/* Iris Core */}
            <circle
              cx="160"
              cy="160"
              r="42"
              fill="url(#irisGrad)"
              stroke="#7AE7FF"
              strokeOpacity="0.7"
              strokeWidth="2"
            />

            {/* Tech Iris Segments */}
            <circle
              cx="160"
              cy="160"
              r="33"
              fill="none"
              stroke="#FFFFFF"
              strokeOpacity="0.45"
              strokeWidth="1.5"
              strokeDasharray="3 5"
            />

            {/* Pupil */}
            <circle cx="160" cy="160" r="19" fill="#071529" />
            <circle
              cx="160"
              cy="160"
              r="19"
              fill="none"
              stroke="#00C2FF"
              strokeWidth="1.8"
            />

            {/* Gaze Target Crosshair */}
            <circle cx="160" cy="160" r="6" fill="#00C2FF" fillOpacity="0.9" />
            <circle cx="160" cy="160" r="2.5" fill="#FFFFFF" />

            {/* Natural specular light reflection */}
            <circle cx="174" cy="145" r="5.5" fill="#FFFFFF" fillOpacity="0.88" />
            <circle cx="147" cy="172" r="2.4" fill="#7AE7FF" fillOpacity="0.7" />
          </g>

          {/* Animated Optical Scan Line */}
          <rect
            x="52"
            y="158"
            width="216"
            height="3.5"
            rx="2"
            fill="url(#scanLineGrad)"
            className="animate-scan-sweep"
          />
        </g>

        {/* Corner HUD brackets */}
        <path d="M 86 92 L 74 92 L 74 104" fill="none" stroke="#00C2FF" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M 234 92 L 246 92 L 246 104" fill="none" stroke="#00C2FF" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M 86 228 L 74 228 L 74 216" fill="none" stroke="#13A67B" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M 234 228 L 246 228 L 246 216" fill="none" stroke="#13A67B" strokeWidth="2.5" strokeLinecap="round" />
      </svg>

      {/* Floating micro status pill (single-line, never wraps) */}
      <div className="absolute -bottom-2 left-1/2 z-20 flex -translate-x-1/2 items-center gap-2 whitespace-nowrap rounded-full border border-[#00C2FF]/40 bg-[#0B1F3A]/95 px-3.5 py-1 text-[11px] font-semibold text-white shadow-lg backdrop-blur">
        <span className="h-2 w-2 shrink-0 rounded-full bg-[#13A67B] shadow-[0_0_8px_#13A67B]" />
        <span className="tracking-wide">GAZE AI ENGINE READY</span>
      </div>
    </div>
  );
}
