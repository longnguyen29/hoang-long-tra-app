import styles from "./GiftShop.module.css";

// Illustrated gift box: lid lifts, tea canisters rise. Used in the hero and as
// the stand-in for a gift box without a photo. Purely decorative.
export default function GiftBoxArt({ canisters = 3, className = "" }) {
  const count = Math.min(4, Math.max(1, canisters));
  const width = 46;
  const gap = 10;
  const total = count * width + (count - 1) * gap;
  const start = 160 - total / 2;
  return (
    <svg className={`${styles.boxArt} ${className}`} viewBox="0 0 320 260" aria-hidden="true" focusable="false">
      <ellipse cx="160" cy="236" rx="128" ry="12" className={styles.boxShadow} />
      <g className={styles.canisters}>
        {Array.from({ length: count }, (_, i) => {
          const x = start + i * (width + gap);
          return (
            <g key={i} style={{ "--i": i }} className={styles.canister}>
              <rect x={x} y="96" width={width} height="92" rx="6" className={styles.canBody} />
              <rect x={x - 2} y="90" width={width + 4} height="14" rx="4" className={styles.canLid} />
              <rect x={x + 8} y="124" width={width - 16} height="30" rx="2" className={styles.canLabel} />
              <path d={`M${x + width / 2} 130c2 3 3 6 2 9-.4 1.6-1.1 3-2 4-1-1-1.6-2.4-2-4-.6-3 .4-6 2-9z`} className={styles.canBud} />
            </g>
          );
        })}
      </g>
      <g className={styles.boxBase}>
        <path d="M40 150h240v76a8 8 0 0 1-8 8H48a8 8 0 0 1-8-8z" className={styles.boxFront} />
        <rect x="40" y="150" width="240" height="8" className={styles.boxTrim} />
        <rect x="150" y="158" width="20" height="76" className={styles.boxRibbon} />
      </g>
      <g className={styles.boxLid}>
        <path d="M30 120h260v26a6 6 0 0 1-6 6H36a6 6 0 0 1-6-6z" className={styles.boxFront} />
        <rect x="30" y="140" width="260" height="6" className={styles.boxTrim} />
        <rect x="150" y="120" width="20" height="32" className={styles.boxRibbon} />
        <path d="M160 120c-14-18-38-16-34-4 3 8 22 6 34 4zm0 0c14-18 38-16 34-4-3 8-22 6-34 4z" className={styles.boxBow} />
      </g>
    </svg>
  );
}
