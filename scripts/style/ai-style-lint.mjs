#!/usr/bin/env node
// ai-style-lint.mjs — /문장점검 의 엔진.
//
// 무엇을: 사용자-노출 본문에서 'AI 티 나는' 문장부호를 검출한다. 현재 규칙:
//   • em-dash(— U+2014) — 문장/절 사이 부연에 쓰는 대표적 AI 글쓰기 흔적.
//     이 repo 본문은 — 를 쓰지 않는다(쉼표·마침표·괄호로 대체). 코드 주석의 —는 무관.
//   • 가운뎃점(· U+00B7) — 공식 홈페이지 범위(isHomepage)에서만. 2026-11-03 사용자 지목.
//     낱말 묶음('지원·선발')도 구분 기호('A · B')도 쓰지 않는다. 규약: .claude/skills/홈페이지글쓰기/
//
// 범위: content/**/*.{mdx,ts} (발행 본문·데이터 문자열) + components/**/*.tsx (JSX 텍스트·문자열 props).
//   - .mdx : frontmatter·코드펜스(```)·인라인코드(`)를 제외한 본문만 검사.
//   - .ts/.tsx : 라인 주석(//)·블록 주석(/* */)·JSDoc(* )을 제외한 코드/문자열/JSX 텍스트만 검사.
//
// 출력: file:line 으로 위반을 보고. 1건 이상이면 종료코드 1(= lint 실패).
// 확장: AI 흔적 규칙을 추가하려면 아래 RULES 에 한 줄 추가. 범위는 ROOTS.
//
// 주의: 이 스크립트는 사람이 유지보수한다(자동 수정 안 함 — em-dash 제거는 문맥상 쉼표/마침표/삭제가
//       달라 사람·에이전트가 판단). 발화 인용(따옴표 안 실제 크루 말)에 — 가 있으면 그건 그대로 둔다.

import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, extname, relative } from 'node:path'

const ROOTS = ['content', 'components', 'app']
const EXTS = new Set(['.mdx', '.ts', '.tsx'])
const EM = '—' // —

const MIDDOT = '·' // · U+00B7

// 공식 홈페이지(외부 방문자가 읽는 화면) 범위. 홈페이지글쓰기 스킬과 같은 범위다.
// 교육 문서(content/education)와 도서 원고(content/book/chapter-*)는 뺀다.
// 개인정보처리방침 공지는 법정 문구('수집·이용')를 원문 그대로 옮긴 것이라 뺀다.
const HOMEPAGE_FILES = [
  'content/index.mdx',
  'content/contact.mdx',
  'content/book/index.mdx',
  'content/recruiting.ts',
  'content/faq.ts',
  'content/notices.ts',
  'app/layout.tsx', // 머리·푸터
]
function isHomepageContent(rel) {
  if (rel.startsWith('content/notice/')) return !rel.includes('privacy-policy')
  if (rel.startsWith('content/apply/')) return true
  return HOMEPAGE_FILES.includes(rel)
}

// 컴포넌트는 홈페이지 페이지가 실제로 쓰는 것만 본다(<Name 으로 부르는 것 + 그 컴포넌트가
// import './X' 로 부르는 것을 끝까지). 교육 문서 전용 컴포넌트(PromotionPipeline 등)는 저절로 빠진다.
// 그 컴포넌트가 import '../content/X' 로 불러오는 데이터 파일(화면에 그대로 찍히는 라벨)도 포함한다.
let homepageComponents = null
function collectHomepageComponents(files) {
  const exists = new Set(files)
  const queue = []
  const seen = new Set()
  const add = (name, dir = 'components') => {
    for (const ext of ['.tsx', '.ts']) {
      const rel = `${dir}/${name}${ext}`
      if (exists.has(rel) && !seen.has(rel)) {
        seen.add(rel)
        queue.push(rel)
      }
    }
  }
  for (const f of files.filter(isHomepageContent)) {
    for (const m of readFileSync(f, 'utf8').matchAll(/<([A-Z][A-Za-z0-9]*)/g)) add(m[1])
  }
  while (queue.length) {
    const f = queue.shift()
    if (!f.startsWith('components/')) continue
    const src = readFileSync(f, 'utf8')
    for (const m of src.matchAll(/from '\.\/([A-Za-z0-9]+)'/g)) add(m[1])
    for (const m of src.matchAll(/from '\.\.\/content\/([A-Za-z0-9-]+)'/g)) add(m[1], 'content')
  }
  return seen
}

function isHomepage(rel) {
  if (homepageComponents.has(rel)) return true
  return isHomepageContent(rel)
}

/**
 * 검출 규칙. char = 찾을 문자, label = 보고 라벨, hint = 고치는 법.
 * scope(rel) = 이 규칙을 적용할 파일(없으면 전체). keepQuotes = .mdx 에서 따옴표 구간도 검사
 * (가운뎃점은 JSX 속성 문자열 meta="A · B" 에 잘 숨어서 따옴표를 지우면 놓친다).
 */
const RULES = [
  { char: EM, label: 'em-dash(—)', hint: '쉼표·마침표·괄호로 대체하거나 제거 (문장 사이 부연 = AI 흔적)' },
  {
    char: MIDDOT,
    label: '가운뎃점(·)',
    hint: '홈페이지 글에는 쓰지 않는다. 낱말 묶음은 "와/과"나 쉼표로, 구분 기호는 문장으로 풀거나 줄을 나눈다',
    scope: isHomepage,
    keepQuotes: true,
  },
]

function walk(dir, out = []) {
  let entries
  try {
    entries = readdirSync(dir)
  } catch {
    return out
  }
  for (const name of entries) {
    if (name === 'node_modules' || name.startsWith('.')) continue
    const p = join(dir, name)
    if (statSync(p).isDirectory()) walk(p, out)
    else if (EXTS.has(extname(p))) out.push(p)
  }
  return out
}

/** .mdx 본문에서 검사 대상 텍스트만 남긴다(frontmatter·코드펜스·인라인코드 제거). */
function mdxBodyLines(lines, keepQuotes = false) {
  let inFence = false
  let inFront = false
  let inJsxComment = false
  return lines.map((raw, i) => {
    const t = raw.trim()
    // 여러 줄 JSX 주석 {/* ... */} 은 본문이 아니다
    if (inJsxComment) {
      if (raw.includes('*/}')) inJsxComment = false
      return ''
    }
    if (raw.includes('{/*') && !raw.includes('*/}', raw.indexOf('{/*'))) {
      inJsxComment = true
      return raw.slice(0, raw.indexOf('{/*'))
    }
    if (i === 0 && t === '---') {
      inFront = true
      return ''
    }
    if (inFront) {
      if (t === '---') inFront = false
      return ''
    }
    if (t.startsWith('```')) {
      inFence = !inFence
      return ''
    }
    if (inFence) return ''
    if (t.startsWith('>')) return '' // 블록쿼트(인용)는 verbatim — 검사 제외
    // 인용 안 —는 예외(발화 인용 verbatim). 따옴표 구간·JSX주석·인라인코드를 지운 뒤 검사.
    const stripped = raw
      .replace(/\{\/\*[\s\S]*?\*\/\}/g, '') // JSX 주석 {/* */}
      .replace(/`[^`]*`/g, '') // 인라인 코드
    if (keepQuotes) return stripped
    return stripped
      .replace(/"[^"]*"/g, '') // 큰따옴표 인용
      .replace(/'[^']*'/g, '') // 작은따옴표 인용
  })
}

/** .ts/.tsx 에서 주석을 제거한 코드/문자열/JSX 텍스트만 남긴다. */
function codeNonCommentLines(lines) {
  let inBlock = false
  return lines.map((raw) => {
    let line = raw
    if (inBlock) {
      const end = line.indexOf('*/')
      if (end === -1) return ''
      line = line.slice(end + 2)
      inBlock = false
    }
    line = line.replace(/\/\*[^]*?\*\//g, '') // 한 줄 내 블록 주석
    const open = line.indexOf('/*')
    if (open !== -1) {
      line = line.slice(0, open)
      inBlock = true
    }
    const lc = line.indexOf('//')
    if (lc !== -1) line = line.slice(0, lc) // 라인 주석
    if (line.trim().startsWith('*')) return '' // JSDoc 본문 줄
    return line
  })
}

const files = ROOTS.flatMap((r) => walk(r)).map((f) => relative(process.cwd(), f))
homepageComponents = collectHomepageComponents(files)
let total = 0
const report = []

for (const f of files) {
  const rel = relative(process.cwd(), f)
  const lines = readFileSync(f, 'utf8').split('\n')
  const isMdx = f.endsWith('.mdx')
  const scans = {
    plain: isMdx ? mdxBodyLines(lines) : codeNonCommentLines(lines),
    quoted: isMdx ? mdxBodyLines(lines, true) : codeNonCommentLines(lines),
  }
  const hits = []
  for (const rule of RULES) {
    if (rule.scope && !rule.scope(rel)) continue
    const scan = rule.keepQuotes ? scans.quoted : scans.plain
    scan.forEach((text, i) => {
      if (text.includes(rule.char)) hits.push({ line: i + 1, rule: rule.label, raw: lines[i].trim() })
    })
  }
  hits.sort((a, b) => a.line - b.line)
  if (hits.length) {
    report.push({ f: rel, hits })
    total += hits.length
  }
}

if (total === 0) {
  console.log('✓ /문장점검 통과 — 본문에 AI 흔적 문장부호 없음.')
  process.exit(0)
}

console.log(`✖ /문장점검 — 본문에서 AI 흔적 ${total}건 발견 (코드 주석 제외):\n`)
for (const { f, hits } of report) {
  console.log(`  ${f}`)
  for (const h of hits) console.log(`    ${h.line}  [${h.rule}]  ${h.raw.slice(0, 90)}`)
}
console.log('\n고치는 법:')
for (const rule of RULES) console.log(`  • ${rule.label}: ${rule.hint}`)
console.log('  • 따옴표 안 실제 발화 인용(크루·코치 말)에 들어간 경우는 그대로 둔다.')
process.exit(1)
