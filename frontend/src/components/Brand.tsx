export default function Brand() {
  return (
    <span className="brand">
      <svg width="36" height="36" viewBox="0 0 40 40" aria-hidden="true">
        <rect width="40" height="40" rx="10" fill="var(--lime)" />
        <path
          d="M8 18v5m8-13v21m8-17v12m8-9v6"
          transform="matrix(1 0 -.18 1 4 0)"
          stroke="#141414"
          strokeWidth="5"
          strokeLinecap="round"
        />
      </svg>
      GoBooker
    </span>
  );
}
