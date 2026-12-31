export const SITE_NAME = '年轮';
export const DEFAULT_TITLE = '年轮 · 中国历史纪年 ↔ 公元纪年';
export const DEFAULT_DESCRIPTION =
  '年轮：中国历史纪年与公元纪年双向换算工具。输入公元年份查看当年各政权纪年，输入年号、帝王纪年、民国纪年或干支查看公元年份。';

export interface PageMeta {
  title?: string;
  description?: string;
  /** 覆盖规范链接与 og:url（用于带查询参数但不应分别收录的页面）。 */
  canonical?: string;
}

function setMeta(attr: 'name' | 'property', key: string, content: string): void {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function setCanonical(href: string): void {
  let el = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', 'canonical');
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

export function currentUrl(): string {
  const url = new URL(window.location.href);
  url.hash = '';
  return url.toString();
}

/** 同步标题、描述、Open Graph / Twitter 卡片与规范链接（客户端路由切换时调用）。 */
export function applyPageMeta({ title, description, canonical }: PageMeta): void {
  const fullTitle = title ? `${title} · ${SITE_NAME}` : DEFAULT_TITLE;
  const desc = description ?? DEFAULT_DESCRIPTION;
  const url = canonical ?? currentUrl();

  document.title = fullTitle;
  setMeta('name', 'description', desc);
  setMeta('property', 'og:title', fullTitle);
  setMeta('property', 'og:description', desc);
  setMeta('property', 'og:url', url);
  setMeta('name', 'twitter:title', fullTitle);
  setMeta('name', 'twitter:description', desc);
  setCanonical(url);
}
