import styles from './LoadingPanel.module.css';

export default function LoadingPanel({ label, catalog = false }) {
  return <div className={styles.panel} data-catalog={catalog || undefined}>
    <p role="status">{label}</p>
    <div aria-hidden="true" className={styles.rows}>
      {[0, 1, 2].map(row => <div key={row} className={styles.row}>
        <i/><div><b/><span/></div>
      </div>)}
    </div>
  </div>;
}
