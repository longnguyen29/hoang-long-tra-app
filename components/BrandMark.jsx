// Brand mark: one tea bud and two leaves (một tôm hai lá), the fine-plucking
// standard for Shan Tuyết. Replaces the former Chinese-character seal.
// Inherits colour from `currentColor` and scales with the parent font size.
export default function BrandMark({ size = "1.6em", className, style }) {
  return (
    <svg
      className={className}
      style={{ display: "block", flexShrink: 0, ...style }}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M12 1.8c1.7 2.3 2.4 4.8 1.8 7.4-.3 1.3-.9 2.4-1.8 3.3-.9-.9-1.5-2-1.8-3.3-.6-2.6.1-5.1 1.8-7.4z" />
      <path d="M11.4 15.4C10.3 11.8 7.4 9.7 3.3 9.6c.6 3.9 3.6 6.2 8.1 5.8z" />
      <path d="M12.6 18.4c1.1-3.6 4-5.7 8.1-5.8-.6 3.9-3.6 6.2-8.1 5.8z" />
      <path d="M12 12.6v9.2" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" fill="none" />
    </svg>
  );
}
