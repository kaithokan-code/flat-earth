export function DiscLogo({ size = 36, className = '' }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      aria-hidden="true"
      className={className}
      style={{ filter: 'drop-shadow(0 0 10px rgba(34,211,238,0.45))' }}
    >
      <g className="fe-spin-slow">
        <circle cx="50" cy="50" r="46" fill="#041820" stroke="#22D3EE" strokeWidth="2.5" />
        <circle cx="50" cy="50" r="34" fill="none" stroke="rgba(34,211,238,0.35)" strokeDasharray="4 4" />
        <circle cx="50" cy="50" r="20" fill="none" stroke="rgba(34,211,238,0.45)" />
        <path d="M50 4V96M4 50H96" stroke="rgba(34,211,238,0.28)" strokeWidth="1" />
        <path d="M18 18L82 82M82 18L18 82" stroke="rgba(34,211,238,0.16)" strokeWidth="1" />
        <circle cx="50" cy="50" r="4.5" fill="#22D3EE" />
        <circle cx="50" cy="16" r="2.2" fill="#FACC15" />
      </g>
    </svg>
  )
}
