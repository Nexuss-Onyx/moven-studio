export function BrandMark({ className = 'h-6 w-6' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 28 28"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect
        x="2"
        y="4"
        width="24"
        height="20"
        rx="5"
        stroke="currentColor"
        strokeWidth="1.6"
      />
      <path
        d="M9.5 19.5V8.5L14 14.5L18.5 8.5V19.5"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="21.5" cy="9" r="1.75" fill="var(--accent)" />
    </svg>
  );
}
