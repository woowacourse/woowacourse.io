import styles from './StatGrid.module.css'

interface Stat {
  icon: string
  label: string
  value: number
  unit?: string
}

interface StatGridProps {
  items: Stat[]
  /** 합계 줄 라벨. 넣으면 숫자를 더해 맨 아래에 보여 준다 (예: '예상 참석 인원') */
  totalLabel?: string
}

/** 숫자 카드 묶음 — 트랙별 인원처럼 크기를 견줘 보는 숫자에 쓴다. 막대는 가장 큰 값 기준 비율 */
export function StatGrid({ items, totalLabel }: StatGridProps) {
  const max = Math.max(...items.map((s) => s.value))
  const total = items.reduce((sum, s) => sum + s.value, 0)
  const unit = items[0]?.unit ?? ''

  return (
    <div className={styles.wrap}>
      <ul className={styles.grid}>
        {items.map((s) => (
          <li key={s.label} className={styles.tile}>
            <span className={styles.icon} aria-hidden="true">
              {s.icon}
            </span>
            <span className={styles.label}>{s.label}</span>
            <span className={styles.value}>
              {s.value}
              {s.unit && <span className={styles.unit}>{s.unit}</span>}
            </span>
            <span className={styles.bar} aria-hidden="true">
              <span style={{ width: `${(s.value / max) * 100}%` }} />
            </span>
          </li>
        ))}
      </ul>
      {totalLabel && (
        <div className={styles.total}>
          {totalLabel} <strong>{total}{unit}</strong>
        </div>
      )}
    </div>
  )
}
