interface SiteConfig {
  author: string;
  title: string;
  description: string;
  lang: string;
  since: number;
  greeting: string;
  ogLocale: string;
  shareMessage: string; // 默认分享文案
}

interface NavLink {
  text: string;
  href: string;
}

export const siteConfig: SiteConfig = {
  author: 'Iamwle',
  title: 'Iamwle | 个人空间',
  description: 'Iamwle 的个人空间，记录学习、折腾和日常发现。',
  lang: 'zh-CN',
  since: 2023,
  greeting: 'Welcome to my world.',
  ogLocale: 'zh_CN',
  shareMessage: '分享一篇很棒的文章',
};

export const navLinks: NavLink[] = [
  { text: '首页', href: '/homepage/' },
  { text: '博客', href: '/blog/' },
  { text: '关于', href: '/about/' },
  { text: 'RSS', href: '/rss.xml' },
];
