import type { ReactNode } from 'react'
import styles from './EventBanner.module.css'

interface EventDetail {
  icon: string
  label: string
  value: string
}

interface EventBannerProps {
  /** 제목 위 작은 라벨 (선택). 공지 배너에는 보통 넣지 않는다 */
  eyebrow?: string
  /** 큰 제목. 줄을 나누려면 <br /> */
  title: ReactNode
  /** 일시·장소·마감처럼 한눈에 봐야 할 사실. 없으면 정보 칸을 그리지 않는다 */
  details?: EventDetail[]
  /** 신청 버튼. 외부 주소면 새 탭으로 연다 */
  cta?: { label: string; href: string }
  /** 신청이 끝났을 때 버튼 자리에 보여 줄 문구. 있으면 cta 대신 이 문구를 버튼 모양 없이 보여 준다 */
  closed?: string
  /** public/images/characters/ 아래 파일 이름. '/'로 시작하면 그 경로를 그대로 쓴다(예: '/images/hero/…'). 기본은 유일한 컬러 키비주얼 */
  image?: string
}

/** 행사 공지 머리 배너 — 공지 본문 맨 위에서 일시·장소·신청을 한 번에 보여 준다 */
export function EventBanner({
  eyebrow,
  title,
  details = [],
  cta,
  closed,
  image = '행성이-대표-주황-480.png', // 배너에선 최대 220px로 보여 원본(5611px, 425KB) 대신 480px 사본
}: EventBannerProps) {
  const external = cta?.href.startsWith('http')

  return (
    <section className={styles.banner} aria-label="행사 안내">
      <div className={styles.text}>
        {eyebrow && <span className={styles.eyebrow}>{eyebrow}</span>}
        <div className={styles.title}>{title}</div>

        {details.length > 0 && (
          <dl className={styles.details}>
            {details.map((d) => (
              <div key={d.label} className={styles.detail}>
                <dt>
                  <span aria-hidden="true">{d.icon}</span> {d.label}
                </dt>
                <dd>{d.value}</dd>
              </div>
            ))}
          </dl>
        )}

        {closed ? (
          <p className={styles.closed}>{closed}</p>
        ) : cta && (
          <a
            className={styles.cta}
            href={cta.href}
            {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
          >
            {cta.label}
          </a>
        )}
      </div>

      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className={styles.art} src={image.startsWith('/') ? image : `/images/characters/${image}`} alt="" />
    </section>
  )
}
