import fs from 'node:fs/promises';
import path from 'node:path';
import matter from 'gray-matter';
import MarkdownIt from 'markdown-it';

const root = process.cwd();
const sourceDir = process.env.COLUMNS_SOURCE || path.join(root, 'content', 'columns');
const outputDir = process.env.COLUMNS_OUTPUT || path.join(root, 'column');
const sitemapPath = process.env.COLUMNS_SITEMAP === 'false' ? null : path.join(root, 'sitemap.xml');
const htmlSitemapPath = path.join(root, 'sitemap', 'index.html');
const topPagePath = path.join(root, 'index.html');
const siteUrl = 'https://wasou-jinji.jp';
const imageSizes = {"/assets/column/images/recruiting-information-volume.png":[1731,909],"/assets/images/logo.png":[1774,583],"/assets/column/images/file-7.png":[1731,909],"/assets/column/images/file-9.png":[1731,909],"/assets/column/images/who-2.png":[1731,909],"/assets/column/images/file-4.png":[1731,909],"/assets/column/images/file-3.png":[1731,909],"/assets/images/profile.jpg":[828,887],"/logo-new.png":[1448,456],"/family-governance/hirose.jpg":[828,887],"/seminar11/assets/hirose-yoshihisa.jpg":[828,887]};
const imageSizeAttrs = source => imageSizes[source] ? ` width="${imageSizes[source][0]}" height="${imageSizes[source][1]}"` : '';
const consultationUrl = '/contact/';
const categoryMap = {
  'family-governance': '創業家・同族経営',
  'philosophy-organization': '理念・組織づくり',
  'hr-evaluation': '評価・人事制度',
  'retention-development': '定着・育成',
  recruitment: '採用・求人'
};
const services = {
  'family-governance': {label: '創業家・ファミリーガバナンス', href: '/service/#family'},
  'philosophy-values': {label: '経営理念・価値観・行動指針', href: '/service/#philosophy'},
  'hr-system': {label: '人事制度', href: '/service/#hr-system'},
  'retention-development': {label: '定着・育成', href: '/service/#retention'},
  'recruitment-consulting': {label: '採用コンサルティング', href: '/recruitment/'},
  'recruitment-strategy': {label: '採用戦略・求人', href: '/service/#recruitment'}
};
const md = new MarkdownIt({html:false,linkify:true,typographer:true});
const esc = (value = '') => String(value).replace(/[&<>'"]/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#039;','"':'&quot;'}[char]));
const attr = (value = '') => esc(value).replace(/`/g, '&#096;');
const regexEsc = value => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const inlineKeep = (text, phrases = []) => {
  const safe = normalizeArray(phrases).map(String).filter(Boolean).sort((a, b) => b.length - a.length);
  if (!safe.length) return esc(text);
  const re = new RegExp(`(${safe.map(regexEsc).join('|')})`, 'g');
  return String(text).split(re).map(part => safe.includes(part) ? `<span class="jp-keep">${esc(part)}</span>` : esc(part)).join('');
};
const toIsoDate = value => {
  if (!value) return '';
  if (value instanceof Date && !Number.isNaN(value.valueOf())) return value.toISOString().slice(0, 10);
  const direct = String(value).match(/^(\d{4}-\d{2}-\d{2})/);
  if (direct) return direct[1];
  const parsed = new Date(value);
  return Number.isNaN(parsed.valueOf()) ? '' : parsed.toISOString().slice(0, 10);
};
const formatDate = value => {
  const iso = toIsoDate(value);
  const match = iso.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return match ? `${match[1]}年${Number(match[2])}月${Number(match[3])}日` : '';
};
const normalizeArray = value => Array.isArray(value) ? value.filter(Boolean) : (value ? [value] : []);
const readPosts = async () => {
  let files = [];
  try { files = await fs.readdir(sourceDir); } catch { return []; }
  const posts = [];
  for (const file of files.filter(file => file.endsWith('.md'))) {
    const raw = await fs.readFile(path.join(sourceDir, file), 'utf8');
    const parsed = matter(raw);
    const data = parsed.data || {};
    if (data.published !== true) continue;
    const slug = String(data.slug || path.basename(file, '.md')).trim();
    const categories = normalizeArray(data.categories).filter(category => categoryMap[category]);
    if (!slug || !data.title || !data.published_at || categories.length === 0) continue;
    posts.push({
      slug,
      title: String(data.title),
      title_keep_phrases: normalizeArray(data.title_keep_phrases).map(String),
      title_disable_auto_wrap: data.title_disable_auto_wrap === true,
      categories,
      published_at: toIsoDate(data.published_at),
      updated_at: toIsoDate(data.updated_at),
      intro: String(data.intro || ''),
      excerpt: String(data.excerpt || data.intro || ''),
      eyecatch: String(data.eyecatch || ''),
      eyecatch_alt: String(data.eyecatch_alt || ''),
      preserve_eyecatch: data.preserve_eyecatch === true,
      article_cta_after: Number(data.article_cta_after || 0),
      related_articles_in_order: data.related_articles_in_order === true,
      article_ogp: data.article_ogp === true,
      ogp_image: String(data.ogp_image || data.eyecatch || '/ogp.png'),
      pickup: data.pickup === true,
      wasou_view: data.wasou_view === true,
      show_article_cta: data.show_article_cta === true,
      related_articles: normalizeArray(data.related_articles),
      related_service: String(data.related_service || ''),
      seo_title: String(data.seo_title || ''),
      seo_description: String(data.seo_description || data.excerpt || data.intro || ''),
      body: parsed.content.trim()
    });
  }
  return posts.sort((a, b) => String(b.published_at).localeCompare(String(a.published_at)));
};
const nav = current => `
<button class="site-menu-trigger" type="button" aria-label="メニューを開く" aria-controls="siteMobileNav" aria-expanded="false"><span></span><span></span><span></span></button>
<nav class="site-mobile-nav" id="siteMobileNav" aria-label="サイトメニュー" hidden><div class="site-mobile-nav-head"><span class="site-mobile-nav-title">MENU</span><button class="site-mobile-nav-close" type="button" aria-label="メニューを閉じる">×</button></div><div class="site-mobile-nav-links"><a href="/">TOPページ</a><a href="/family/">なぜファミリー企業</a><a href="/philosophy/">私たちの想い</a><a href="/service/">サービス</a><a class="wasou-mobile-service-link wasou-mobile-recruitment" href="/recruitment/"><span>採用コンサルティング</span><span class="wasou-mobile-service-arrow" aria-hidden="true">→</span></a><a class="wasou-mobile-service-link wasou-mobile-retention" href="/retention/"><span>社員定着・育成・人事制度</span><span class="wasou-mobile-service-arrow" aria-hidden="true">→</span></a><a href="/family-governance/">ファミリーガバナンス</a><a href="/seminar11/">セミナー</a><a href="/column/"${current === 'column' ? ' aria-current="page"' : ' aria-current="location"'}>コラム</a><a href="/company/">会社概要</a><a href="/contact/">ご相談・お問い合わせ</a></div></nav>
<header class="column-site-header"><div class="column-header-inner"><a class="column-brand" href="/" aria-label="和奏人事パートナーズ トップページへ"><img src="/assets/images/logo.png" alt="和奏人事パートナーズ" width="1774" height="583"></a><nav class="column-desktop-nav wasou-service-nav" aria-label="主要メニュー"><a href="/family/">なぜファミリー企業</a><a href="/philosophy/">私たちの想い</a><div class="wasou-service-group"><a href="/service/">サービス</a><button class="wasou-service-toggle" type="button" aria-controls="wasouServiceDropdown" aria-expanded="false" aria-label="サービスの詳細メニューを開く"><span aria-hidden="true">▼</span></button><div class="wasou-service-dropdown" id="wasouServiceDropdown" hidden><a class="wasou-service-item wasou-service-overview" href="/service/"><span class="wasou-service-copy"><span class="wasou-service-title">総合サービス</span><span class="wasou-service-description">和奏の支援内容・サービス全体像</span></span><span class="wasou-service-arrow" aria-hidden="true">→</span></a><a class="wasou-service-item wasou-service-recruitment" href="/recruitment/"><span class="wasou-service-copy"><span class="wasou-service-title">採用コンサルティング</span><span class="wasou-service-description">MASP-CM法</span></span><span class="wasou-service-arrow" aria-hidden="true">→</span></a><a class="wasou-service-item wasou-service-retention" href="/retention/"><span class="wasou-service-copy"><span class="wasou-service-title">社員定着・育成・人事制度</span><span class="wasou-service-description">キャリアロードマップ一体型人事評価制度</span></span><span class="wasou-service-arrow" aria-hidden="true">→</span></a><a class="wasou-service-item wasou-service-governance" href="/family-governance/"><span class="wasou-service-copy"><span class="wasou-service-title">ファミリーガバナンス</span><span class="wasou-service-description">創業家の意思疎通・経営の土台づくり</span></span><span class="wasou-service-arrow" aria-hidden="true">→</span></a></div></div><a href="/seminar11/">セミナー</a><a href="/column/"${current === 'column' ? ' aria-current="page"' : ' aria-current="location"'}>コラム</a><a href="/company/">会社概要</a><a class="header-contact" href="/contact/">ご相談・お問い合わせ</a></nav></div></header>`;
const footer = () => `<footer class="column-footer"><div class="column-footer-inner"><div><a href="/" aria-label="和奏人事パートナーズ トップページへ"><img src="/assets/images/logo.png" alt="和奏人事パートナーズ" width="1774" height="583"></a><p>株式会社和装コンサルタンツ<br>〒108-0074 東京都港区高輪2-14-17 グレイス高輪ビル8階<br>TEL 03-6869-6780</p></div></div><nav class="site-footer-menu" aria-label="サイトメニュー"><p class="site-footer-menu-title">サイトメニュー</p><div class="site-footer-menu-links"><a href="/">トップページ</a><a href="/family/">なぜファミリー企業</a><a href="/philosophy/">私たちの想い</a><a href="/service/">サービス</a><a href="/family-governance/">ファミリーガバナンス</a><a href="/seminar11/">セミナー</a><a href="/column/">コラム</a><a href="/company/">会社概要</a><a href="/contact/">ご相談・お問い合わせ</a><a href="/sitemap/">サイトマップ</a><a href="/privacy.html">プライバシーポリシー</a><a href="/tokutei.html">特定商取引法に基づく表記</a></div></nav><p class="site-copyright">© 2026 和奏人事パートナーズ | 株式会社和装コンサルタンツ</p></footer>`;
const layout = ({title, description, canonical, body, structuredData = '', ogpImage = '', ogpType = 'website'}) => `<!doctype html><html lang="ja"><head><!-- Google Tag Manager --><script>(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','GTM-KFHHHFDB');</script><!-- End Google Tag Manager --><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>${esc(title)}</title><meta name="description" content="${attr(description)}"><link rel="canonical" href="${attr(canonical)}"><meta property="og:type" content="${attr(ogpType)}"><meta property="og:title" content="${attr(title)}"><meta property="og:description" content="${attr(description)}"><meta property="og:url" content="${attr(canonical)}"><meta property="og:image" content="${attr(ogpImage || `${siteUrl}/ogp.png`)}"><link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@400;500;600;700&family=Noto+Serif+JP:wght@400;500;600;700&display=swap" rel="stylesheet"><link rel="stylesheet" href="/assets/css/page-top.css?v=20261125-common-ui1"><link rel="stylesheet" href="/assets/css/site-menu.css?v=20261125-common-ui1"><link rel="stylesheet" href="/assets/css/service-navigation.css?v=20261126-services-1"><script src="/assets/js/service-navigation.js?v=20261126-services-1" defer></script><link rel="stylesheet" href="/assets/css/site-footer-nav.css?v=20261125-common-ui1"><link rel="stylesheet" href="/column/styles.css">${structuredData ? `<script type="application/ld+json">${structuredData}</script>` : ''}<script src="/assets/js/page-top.js?v=20261125-common-ui1" defer></script><script src="/assets/js/site-menu.js?v=20261125-common-ui1" defer></script><link rel="stylesheet" href="/assets/css/japanese-line-wrap.css?v=20261023-03"><script src="/assets/js/japanese-line-wrap.js?v=20261023-03" defer></script></head><body class="site-menu-enabled"><noscript><iframe src="https://www.googletagmanager.com/ns.html?id=GTM-KFHHHFDB" height="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>${body}<button class="site-page-top" type="button" aria-label="ページ上部へ戻る" title="ページ上部へ戻る"><span aria-hidden="true">↑</span></button></body></html>`;
const eyecatchFrame = post => post.preserve_eyecatch && imageSizes[post.eyecatch] ? ` style="aspect-ratio:${imageSizes[post.eyecatch][0]}/${imageSizes[post.eyecatch][1]}"` : '';
const eyecatchFit = post => post.preserve_eyecatch ? ' style="object-fit:contain"' : '';
const tags = post => `<span class="column-tags">${post.categories.map(category => `<span class="column-tag">${esc(categoryMap[category])}</span>`).join('')}</span>`;
const card = post => `<article class="column-card" data-column-card data-categories="${post.categories.join('|')}">${post.eyecatch ? `<a class="column-card-image" href="/column/${attr(post.slug)}/" aria-label="${attr(post.title)}を読む"${eyecatchFrame(post)}><img src="${attr(post.eyecatch)}" alt=""${imageSizeAttrs(post.eyecatch)}${eyecatchFit(post)}></a>` : ''}<div class="column-card-meta"><time datetime="${attr(post.published_at)}">${formatDate(post.published_at)}</time>${tags(post)}${post.wasou_view ? '<span class="column-tag">WASOU VIEW</span>' : ''}</div><h2><a href="/column/${attr(post.slug)}/">${esc(post.title)}</a></h2><p>${esc(post.excerpt)}</p><a class="column-card-link" href="/column/${attr(post.slug)}/">続きを読む</a></article>`;
const breadcrumb = (items) => `<nav class="column-breadcrumb" aria-label="パンくずリスト">${items.map((item, index) => index === items.length - 1 ? `<span>${esc(item.label)}</span>` : `<a href="${attr(item.href)}">${esc(item.label)}</a> <span aria-hidden="true">/</span> `).join('')}</nav>`;
const normaliseHeadings = body => body.replace(/^# (.+)$/gm, '## $1');
const articleCta = () => `<aside class="article-cta"><a href="${consultationUrl}" target="_blank" rel="noopener">個別相談を申し込む</a></aside>`;
const author = () => `<aside class="article-author"><h2>著者</h2><div class="author-inner"><img src="/assets/images/profile.jpg" alt="廣瀬 祥久" width="828" height="887"><div><p class="author-name">廣瀬 祥久<br>和奏人事パートナーズ 代表</p><p>中小企業の採用・人事・組織づくりを支援。<br>求人だけを見るのではなく、理念・評価・育成・定着・創業家まで含め、「人が集まり、育ち、定着する会社」を経営者と一緒につくっています。</p><p class="author-copy">一人ひとりの音（個性・使命）を、一つの和に。</p></div></div></aside>`;
const categoryIndex = posts => Object.keys(categoryMap).filter(category => posts.some(post => post.categories.includes(category)));
const pageMeta = post => ({title: post.seo_title || `${post.title}｜和奏人事パートナーズ`, description: post.seo_description || post.excerpt || post.intro, canonical: `${siteUrl}/column/${post.slug}/`});
const write = async (file, content) => { await fs.mkdir(path.dirname(file), {recursive:true}); await fs.writeFile(file, content, 'utf8'); };
const updateHtmlSitemap = async posts => {
  let html;
  try {
    html = await fs.readFile(htmlSitemapPath, 'utf8');
  } catch {
    throw new Error(`HTML sitemap not found: ${htmlSitemapPath}`);
  }
  const links = posts.map(post => `  <li><a href="/column/${attr(post.slug)}/"><span class="sitemap-link-label">${inlineKeep(post.title, post.title_keep_phrases)}</span></a></li>`).join('\n');
  const block = `<!-- COLUMN_ARTICLE_LINKS:START -->\n${links}\n<!-- COLUMN_ARTICLE_LINKS:END -->`;
  const markerPattern = /<!-- COLUMN_ARTICLE_LINKS:START -->[\s\S]*?<!-- COLUMN_ARTICLE_LINKS:END -->/;
  if (!markerPattern.test(html)) {
    throw new Error('HTML sitemap column link markers are missing.');
  }
  await fs.writeFile(htmlSitemapPath, html.replace(markerPattern, block), 'utf8');
};
const topColumnCard = post => {
  const href = `/column/${attr(post.slug)}/`;
  const image = post.eyecatch
    ? `<a class="top-column-image" href="${href}" aria-label="${attr(post.title)}を読む"${eyecatchFrame(post)}><img src="${attr(post.eyecatch)}" alt="" decoding="async"${imageSizeAttrs(post.eyecatch)} loading="lazy"${eyecatchFit(post)}></a>`
    : '<div class="top-column-image-placeholder" aria-hidden="true"><span>COLUMN</span></div>';
  return `<article class="top-column-card">${image}<div class="top-column-card-body"><p class="top-column-date">${formatDate(post.published_at)}</p><h3><a href="${href}">${esc(post.title)}</a></h3><p>${esc(post.excerpt)}</p><a class="top-column-read" href="${href}">記事を読む</a></div></article>`;
};
const updateTopColumns = async posts => {
  let html;
  try {
    html = await fs.readFile(topPagePath, 'utf8');
  } catch {
    throw new Error(`Top page not found: ${topPagePath}`);
  }
  const latest = posts.slice(0, 3);
  const cards = latest.length ? latest.map(topColumnCard).join('\n') : '<article class="top-column-card"><div class="top-column-image-placeholder" aria-hidden="true"><span>COLUMN</span></div><div class="top-column-card-body"><p class="top-column-date">準備中</p><h3>コラムを読み込んでいます。</h3><p>公開済みの最新コラムをここに表示します。</p></div></article>';
  const block = `<!-- TOP_LATEST_COLUMNS:START -->\n    <div class="top-column-grid" aria-label="最新コラム">${cards}</div>\n    <!-- TOP_LATEST_COLUMNS:END -->`;
  const markerPattern = /<!-- TOP_LATEST_COLUMNS:START -->[\s\S]*?<!-- TOP_LATEST_COLUMNS:END -->/;
  if (!markerPattern.test(html)) {
    throw new Error('Top-page latest column markers are missing.');
  }
  await fs.writeFile(topPagePath, html.replace(markerPattern, block), 'utf8');
};
const generatedMarker = path.join(outputDir, '.generated-pages.json');
const previous = async () => { try { return JSON.parse(await fs.readFile(generatedMarker, 'utf8')); } catch { return {paths: []}; } };
const removePrevious = async marker => {
  for (const item of marker.paths || []) {
    const target = path.join(outputDir, item);
    await fs.rm(target, {recursive:true, force:true});
  }
};
const build = async () => {
  const posts = await readPosts();
  const marker = await previous();
  await removePrevious(marker);
  const generated = [];
  const categories = categoryIndex(posts);
  const filter = categories.length ? `<div class="column-filter" data-column-filter aria-label="カテゴリで絞り込む"><button type="button" data-category="all" aria-pressed="true">すべて</button>${categories.map(category => `<button type="button" data-category="${category}" aria-pressed="false">${esc(categoryMap[category])}</button>`).join('')}</div>` : '';
  const featured = posts.filter(post => post.pickup);
  const pickup = featured.length ? `<section class="pickup" aria-labelledby="pickup-title"><span class="column-eyebrow">PICK UP</span><div class="pickup-grid">${featured[0].eyecatch ? `<a class="pickup-image" href="/column/${attr(featured[0].slug)}/"${eyecatchFrame(featured[0])}><img src="${attr(featured[0].eyecatch)}" alt=""${imageSizeAttrs(featured[0].eyecatch)}${eyecatchFit(featured[0])}></a>` : ''}<div class="pickup-content"><div class="column-card-meta"><time datetime="${attr(featured[0].published_at)}">${formatDate(featured[0].published_at)}</time>${tags(featured[0])}</div><h2 id="pickup-title"><a href="/column/${attr(featured[0].slug)}/">${esc(featured[0].title)}</a></h2><p>${esc(featured[0].excerpt)}</p><a class="pickup-link" href="/column/${attr(featured[0].slug)}/">記事を読む →</a></div></div></section>` : '';
  const indexMain = `${nav('column')}<main><section class="column-hero"><div class="column-hero-inner"><span class="column-eyebrow">COLUMN</span><h1>コラム</h1><p>採用・人事・組織づくりを、ファミリー企業の経営という視点から考えます。</p></div></section><div class="column-main"><div class="column-container">${pickup}<section aria-labelledby="latest-title"><span class="column-eyebrow">LATEST</span><h2 class="column-section-title" id="latest-title">最新の記事</h2>${posts.length ? `${filter}<p class="column-no-results" data-column-no-results hidden>該当する記事はありません。</p><div class="column-grid">${posts.map(card).join('')}</div><script src="/column/filter.js" defer></script>` : '<div class="column-empty">現在、コラムを準備中です。</div>'}</section></div></div></main>${footer()}`;
  await write(path.join(outputDir, 'index.html'), layout({title:'コラム｜和奏人事パートナーズ', description:'和奏人事パートナーズのコラム。採用・人事・組織づくりを、ファミリー企業の経営という視点から考えます。', canonical:`${siteUrl}/column/`, body:indexMain}));
  generated.push('index.html');
  for (const category of categories) {
    const filtered = posts.filter(post => post.categories.includes(category));
    const categoryMain = `${nav('column-section')}<main>${breadcrumb([{label:'TOP',href:'/'},{label:'コラム',href:'/column/'},{label:categoryMap[category]}])}<section class="column-hero"><div class="column-hero-inner"><span class="column-eyebrow">COLUMN CATEGORY</span><h1>${esc(categoryMap[category])}</h1><p>「${esc(categoryMap[category])}」に関する記事一覧です。</p>${category === "recruitment" ? '<p><a href="/recruitment/">和奏の採用コンサルティング・MASP-CM法を見る</a></p><p><a href="/retention/">採用後の社員定着・育成・人事制度の支援を見る</a></p>' : ""}</div></section><div class="column-main"><div class="column-container"><div class="column-grid">${filtered.map(card).join('')}</div></div></div></main>${footer()}`;
    const categoryPath = path.join('category', category, 'index.html');
    await write(path.join(outputDir, categoryPath), layout({title:`${categoryMap[category]}｜コラム｜和奏人事パートナーズ`, description:`${categoryMap[category]}に関するコラム一覧です。`, canonical:`${siteUrl}/column/category/${category}/`, body:categoryMain}));
    generated.push(categoryPath);
  }
  for (const post of posts) {
    const meta = pageMeta(post);
    const related = post.related_articles_in_order ? post.related_articles.map(slug => posts.find(item => item.slug === slug)).filter(Boolean) : posts.filter(item => post.related_articles.includes(item.slug));
    const service = services[post.related_service];
    const paragraphs = normaliseHeadings(post.body).split(/\n\s*\n/);
    const midCta = post.show_article_cta && post.article_cta_after > 0 && post.article_cta_after < paragraphs.length;
    const renderedBody = midCta ? md.render(paragraphs.slice(0, post.article_cta_after).join("\n\n")) + articleCta() + md.render(paragraphs.slice(post.article_cta_after).join("\n\n")) : md.render(normaliseHeadings(post.body));
    const structuredData = JSON.stringify({'@context':'https://schema.org','@type':'BlogPosting',headline:post.title,datePublished:post.published_at,dateModified:post.updated_at || post.published_at,description:meta.description,mainEntityOfPage:meta.canonical,image:`${siteUrl}${post.ogp_image}`,author:{'@type':'Person',name:'廣瀬 祥久'},publisher:{'@type':'Organization',name:'和奏人事パートナーズ'}});
    const articleMain = `${nav('column-section')}<main>${breadcrumb([{label:'TOP',href:'/'},{label:'コラム',href:'/column/'},{label:post.title}])}<article class="article-shell"><header class="article-header"><div class="article-meta"><time datetime="${attr(post.published_at)}">${formatDate(post.published_at)}</time>${tags(post)}${post.wasou_view ? '<span class="column-tag">WASOU VIEW</span>' : ''}</div><h1${(post.title_keep_phrases.length || post.title_disable_auto_wrap) ? ' data-jp-wrap-skip' : ''}>${inlineKeep(post.title, post.title_keep_phrases)}</h1><p class="article-intro">${esc(post.intro)}</p>${post.eyecatch ? `<figure class="article-eyecatch"${eyecatchFrame(post)}><img src="${attr(post.eyecatch)}" alt="${attr(post.eyecatch_alt)}"${imageSizeAttrs(post.eyecatch)}${eyecatchFit(post)}></figure>` : ''}</header><div class="article-body">${renderedBody}</div>${post.show_article_cta && !midCta ? articleCta() : ''}${author()}${related.length ? `<section class="article-related" aria-labelledby="related-title"><h2 id="related-title">関連記事</h2><div class="related-grid">${related.map(item => `<a href="/column/${attr(item.slug)}/">${esc(item.title)}</a>`).join('')}</div></section>` : ''}${service ? `<section class="article-service" aria-labelledby="service-title"><h2 id="service-title">関連サービス</h2><div class="article-service-box"><p>${esc(service.label)}</p><a href="${attr(service.href)}">サービスの詳細を見る →</a></div></section>` : ''}</article></main>${footer()}`;
    const articlePath = path.join(post.slug, 'index.html');
    await write(path.join(outputDir, articlePath), layout({...meta, body:articleMain, structuredData, ...(post.article_ogp ? {ogpImage: `${siteUrl}${post.ogp_image}`, ogpType: 'article'} : {})}));
    generated.push(articlePath);
  }
  await write(generatedMarker, JSON.stringify({paths: generated}, null, 2));
  if (sitemapPath) {
    let sitemap = await fs.readFile(sitemapPath, 'utf8');
    const urls = [
      {loc:`${siteUrl}/column/`, lastmod:'2026-11-25', priority:'0.7'},
      ...categories.map(category => ({loc:`${siteUrl}/column/category/${category}/`, priority:'0.5'})),
      ...posts.map(post => ({loc:`${siteUrl}/column/${post.slug}/`, lastmod:post.updated_at || post.published_at, priority:'0.6'}))
    ];
    const block = `  <!-- COLUMN_URLS:START -->\n${urls.map(url => `  <url>\n    <loc>${url.loc}</loc>${url.lastmod ? `\n    <lastmod>${url.lastmod}</lastmod>` : ''}\n    <changefreq>monthly</changefreq>\n    <priority>${url.priority}</priority>\n  </url>`).join('\n')}\n  <!-- COLUMN_URLS:END -->`;
    const markerPattern = /  <!-- COLUMN_URLS:START -->[\s\S]*?  <!-- COLUMN_URLS:END -->/;
    sitemap = markerPattern.test(sitemap) ? sitemap.replace(markerPattern, block) : sitemap.replace('</urlset>', `${block}\n</urlset>`);
    await fs.writeFile(sitemapPath, sitemap, 'utf8');
  }
  await updateHtmlSitemap(posts);
  await updateTopColumns(posts);
  console.log(`Generated ${posts.length} published article(s), ${categories.length} category page(s).`);
};
await build();
