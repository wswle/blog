import { t } from "../i18n";

const author = "Iamwle";

interface SiteConfig {
  author: string;
  title: string;
  description: string;
  lang: string;
  since: number;
  greeting: string;
  ogLocale: string;
}

interface NavLink {
  text: string;
  href: string;
}

export const siteConfig: SiteConfig = {
  author,
  title: t("site.title", { author }),
  description: t("site.description", { author }),
  lang: 'zh-CN',
  since: 2023,
  greeting: 'Welcome to my world.',
  ogLocale: 'zh_CN',
};

export const navLinks: NavLink[] = [
  { text: 'nav.home', href: '/homepage/' },
  { text: 'nav.blog', href: '/blog/' },
  { text: 'nav.about', href: '/about/' },
  { text: 'RSS', href: '/rss.xml' },
];
