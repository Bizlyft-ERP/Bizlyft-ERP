export function BizlyftLogo({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 56 56" fill="none" className={className} aria-label="Bizlyft logo">
      <path d="M12 38L28 10L44 38" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="25" y="30" width="6" height="18" rx="3" fill="#007AFF" />
      <rect x="14" y="36" width="6" height="12" rx="3" fill="currentColor" opacity="0.35" />
      <rect x="36" y="36" width="6" height="12" rx="3" fill="currentColor" opacity="0.35" />
    </svg>
  );
}
