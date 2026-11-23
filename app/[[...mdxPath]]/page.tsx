import { generateStaticParamsFor, importPage } from 'nextra/pages'
import { useMDXComponents } from '../../mdx-components'
import notices from '../../content/notices'
import { SITE_DESCRIPTION, SITE_OPEN_GRAPH, SITE_TWITTER } from '../site-meta'

export const generateStaticParams = generateStaticParamsFor('mdxPath')

export async function generateMetadata(props: { params: Promise<{ mdxPath?: string[] }> }) {
  const params = await props.params
  const { metadata } = await importPage(params.mdxPath)

  // 대표 주소(canonical). trailingSlash 설정과 같게 끝에 / 를 붙인다(/apply/about/).
  // metadataBase(layout.tsx)가 있어 https://woowacourse.io 를 앞에 붙인 절대 주소로 나간다
  const segments = params.mdxPath ?? []
  const alternates = { canonical: segments.length ? `/${segments.join('/')}/` : '/' }

  // 공지 상세: 링크 공유 미리보기의 제목·설명을 content/notices.ts 에서 가져온다.
  // 본문 '# 제목'에는 이모지가 붙을 수 있는데(🤝), 슬랙은 그것을 ':handshake:' 글자로 보여 준다
  const [section, slug] = params.mdxPath ?? []
  const notice = section === 'notice' && slug ? notices.find((n) => n.slug === slug) : undefined
  if (notice) {
    const description = notice.description ?? SITE_DESCRIPTION
    return {
      ...metadata,
      title: notice.title,
      description,
      alternates,
      openGraph: {
        ...SITE_OPEN_GRAPH,
        type: 'article',
        title: notice.title,
        description,
        url: `/notice/${notice.slug}/`,
        publishedTime: notice.date,
      },
      twitter: { ...SITE_TWITTER, title: notice.title, description },
    }
  }

  return { ...metadata, alternates }
}

const Wrapper = useMDXComponents().wrapper

export default async function Page(props: { params: Promise<{ mdxPath?: string[] }> }) {
  const params = await props.params
  const result = await importPage(params.mdxPath)
  const { default: MDXContent, toc, metadata, sourceCode } = result
  return (
    <Wrapper toc={toc} metadata={metadata} sourceCode={sourceCode}>
      <MDXContent {...props} params={params} />
    </Wrapper>
  )
}
