import styles from './NoticeBack.module.css'

/** 공지 상세 맨 아래 '공지 목록'으로 돌아가는 링크. 지원 페이지 맨 아래 Nextra 페이지 넘김과 같은 모양 */
export function NoticeBack() {
  return (
    <nav className={styles.wrap} aria-label="공지 목록으로">
      <a className={styles.link} href="/notice">
        <svg viewBox="0 0 24 24" stroke="currentColor" fill="none" strokeWidth={2} height={20} aria-hidden="true">
          <path d="M15 19l-7-7 7-7" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        공지 목록
      </a>
    </nav>
  )
}
