export function Logo({ size = 30 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <rect x="3" y="5" width="20" height="24" rx="6" fill="#241433" />
      <rect x="9" y="3" width="20" height="24" rx="6" fill="#FF8A3D" stroke="#241433" strokeWidth="2.2" />
      <circle cx="16" cy="12" r="3" fill="#FFE27A" stroke="#241433" strokeWidth="1.8" />
      <path d="M11 23l5-5 3 3 3-3 5 5" fill="none" stroke="#241433" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
