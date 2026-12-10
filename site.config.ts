// 1. 定义类型接口，保证代码里引用时有提示
interface SiteConfig {
  author: string;
  title: string;
  description: string;
  lang: string;
  ogLocale: string;
  shareMessage: string; // 默认分享文案
}

interface NavLink {
  text: string;
  href: string;
}

interface SocialLink {
  name: string;
  href: string;
  icon: string; // 对应图标库的 icon name
}

// 2. 全局配置数据
export const siteConfig: SiteConfig = {
  author: 'Iamwle',
  title: 'Iamwle | 个人空间',
  description: 'Iamwle 的个人空间，记录学习、折腾和日常发现。',
  lang: 'zh-CN',
  ogLocale: 'zh_CN',
  shareMessage: '分享一篇很棒的文章',
};

// 3. 导航菜单配置
export const navLinks: NavLink[] = [
  { text: '首页', href: '/homepage/' },
  { text: '博客', href: '/blog/' },
  { text: '关于', href: '/about/' },
];

// 4. 社交链接配置
export const socialLinks: SocialLink[] = [
  // Add verified profile URLs here when they're ready to publish.
];

