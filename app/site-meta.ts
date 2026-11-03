// 사이트 공통 링크 공유 미리보기(슬랙·카카오톡 등) 값. layout.tsx 와 공지 상세 메타데이터가 같이 쓴다.
// Next.js 는 하위 페이지가 openGraph 를 지정하면 상위 값을 통째로 덮어쓰므로, 이미지를 여기서 한 번만 정의한다.

export const SITE_NAME = '우아한테크코스'

export const SITE_DESCRIPTION = '우아한테크코스의 소개와 교육 과정, 지원 안내, 공지사항을 담은 공식 홈페이지'

/** 1200x630. 모든 페이지가 같은 이미지를 쓴다 */
export const OG_IMAGE = { url: '/images/og-v2.png', width: 1200, height: 630, alt: SITE_NAME }

export const SITE_OPEN_GRAPH = {
  type: 'website' as const,
  siteName: SITE_NAME,
  locale: 'ko_KR',
  images: [OG_IMAGE],
}

export const SITE_TWITTER = {
  card: 'summary_large_image' as const,
  images: [OG_IMAGE.url],
}
