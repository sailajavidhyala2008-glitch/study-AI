interface BrandLogoProps {
  className?: string;
  inverted?: boolean;
}

export function BrandLogo({ className = '', inverted = false }: BrandLogoProps) {
  return (
    <span className={`inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 ${className}`}>
      <svg
        width="28"
        height="28"
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect
          width="32"
          height="32"
          rx="8"
          fill={inverted ? '#7C3AED' : '#0F1E3D'}
        />
        <path
          d="M8.5 11.2L16 7.5L23.5 11.2L16 14.9L8.5 11.2Z"
          fill="#E0F2FE"
        />
        <path
          d="M11 14.5V20.2C11 21.8 13.2 23.2 16 23.2C18.8 23.2 21 21.8 21 20.2V14.5L16 17L11 14.5Z"
          fill="#A78BFA"
        />
        <path
          d="M23.5 11.2V18.2"
          stroke="#38BDF8"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>
      <span
        className={`font-display text-lg font-bold tracking-tight ${
          inverted ? 'text-white' : 'text-[#0F1E3D]'
        }`}
      >
        StudyAI
      </span>
    </span>
  );
}
