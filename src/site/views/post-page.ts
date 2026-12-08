/** Trang chi tiết bài viết. */
import { convertLexicalToHTML } from '@payloadcms/richtext-lexical/html'

import { mediaUrl } from '@/modules/catalog/views/product-card'
import { listPublishedPosts } from '@/modules/content/content.repository'
import { formatDate } from '@/shared/format'
import { esc, jsonLdScript } from '@/shared/html/escape'
import { SITE_URL } from '@/site/config'
import articleDefaults from '@/site/content/article-defaults.json'
import { renderDocument } from '@/site/document'
import { genericHead } from '@/site/layout/head'

/** Banner đầu bài dựng từ tiêu đề: tách tiêu đề thành hai dòng ở dấu hai chấm hoặc giữa câu. */
function hero(post: any, image: string) {
  const words = String(post.title).trim().split(/\s+/)
  const colon = String(post.title).indexOf(':')
  const cut =
    colon > 0
      ? String(post.title)
          .slice(0, colon + 1)
          .split(/\s+/).length
      : Math.ceil(words.length / 2)
  const first = words.slice(0, cut)
  const second = words.slice(cut).join(' ')
  const short = post.title.length > 30 ? post.title.slice(0, 30) : post.title
  return `<section class="hero hero-master sub-hero"><div class="hero-bg-media" data-hero-src="${esc(image)}"><img src="${esc(image)}" alt="${esc(post.title)} | ENOVA" class="hero-slide-img" fetchpriority="high" loading="eager" width="1280" height="720"></div>${articleDefaults.heroOverlay}<div class="container hero-container"><div class="hero-content-col"><div class="breadcrumb"><a href="/" class="">Trang chủ</a> <span>›</span> ${esc(short)}</div><span class="hero-eyebrow">${esc(String(post.category || 'Kiến thức').toLocaleUpperCase('vi'))}</span><h1 class="hero-title"><span class="hero-title-line hero-line-white hero-serif-title hero-line-sm"><span class="hero-serif-accent">${esc(first.slice(0, 3).join(' '))}</span> ${esc(first.slice(3).join(' '))}</span><span class="hero-title-line hero-mint-accent hero-serif-title hero-line-sm">${esc(second)}</span></h1><p class="hero-desc">${esc(post.lead)}</p>${articleDefaults.heroTail}`
}

function articleBody(post: any) {
  if (post.contentType === 'html') return post.contentHtml || ''
  return post.content ? convertLexicalToHTML({ data: post.content, disableContainer: true }) : ''
}

async function relatedPosts(post: any) {
  return (await listPublishedPosts())
    .filter((p) => p.slug !== post.slug && (p.category === 'Dự án') === (post.category === 'Dự án'))
    .slice(0, 5)
    .map(
      (p) =>
        `<div class="related-post"><a href="/kien-thuc/${esc(p.slug)}" class="">${esc(p.title)}</a><small>${esc(p.category)}</small></div>`,
    )
    .join('')
}

export async function renderPostPage(post: any) {
  const cover = mediaUrl(post.cover || post.cardImage)
  const dateLine = post.dateLine || `Cập nhật: ${formatDate(post.publishedAt)} • Tác giả: ${post.author || 'ENOVA'}`
  const media = post.cover
    ? `<div class="article-media-box" style="margin-bottom:24px;border-radius:12px;overflow:hidden;box-shadow:0 4px 20px rgba(0,0,0,0.08);"><img src="${esc(cover)}" alt="${esc(post.title)}" class="article-hero-img" width="900" height="600" decoding="async" loading="lazy"><figcaption style="padding:10px 14px;background:#f8fafc;color:#64748b;font-size:13px;border-top:1px solid #e2e8f0;">${esc(post.caption || post.title)}</figcaption></div>`
    : ''
  const article = `<article class="article-body"><div class="article-meta-header"><span class="micro-label">${esc(post.category || 'Kiến thức')}</span><span class="article-date">${esc(dateLine)}</span></div><h1 class="article-main-title">${esc(post.title)}</h1><p class="article-lead" style="font-size:17px;line-height:1.75;color:#475569;margin-bottom:20px;font-weight:500;">${esc(post.lead)}</p>${media}<div class="article-markdown-content" style="line-height:1.8;font-size:16px;color:#1e293b;">${articleBody(post)}</div>${post.afterHtml || articleDefaults.afterHtml}</article>`
  const sidebar = `<aside class="article-sidebar"><div class="sidebar-box author-box">${post.authorBoxHtml || articleDefaults.authorBoxHtml}</div><div class="sidebar-box related-box"><h4>Bài viết cùng chuyên mục</h4>${await relatedPosts(post)}</div>${articleDefaults.ctaMini}</aside>`
  const main = `<main id="main"><section class="section-space container article-layout">${article}${sidebar}</section>${post.extraHtml || articleDefaults.extraHtml}</main>`

  const pagePath = `/kien-thuc/${post.slug}`
  const head = genericHead(pagePath, post.seoTitle || `${post.title} | ENOVA`, post.seoDescription || post.lead, cover)
  const jsonLd = jsonLdScript({
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: post.title,
    description: post.lead,
    datePublished: post.publishedAt,
    dateModified: post.updatedAt,
    image: `${SITE_URL}${cover}`,
    author: { '@type': 'Organization', name: post.author || 'ENOVA' },
  })
  return renderDocument(pagePath, head + jsonLd, (post.heroHtml || hero(post, cover)) + main)
}
