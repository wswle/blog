import { faBilibili, faFacebook, faGithub, faInstagram, faTelegram, faTiktok, faWeixin, faXTwitter, faYoutube } from "@fortawesome/free-brands-svg-icons";
import { faEnvelope } from "@fortawesome/free-solid-svg-icons";

const email = "wswle47@gmail.com";
const wechatId = "iamwle-cn";
const telegramUser = "IAMWLE";

export const socialLinks = [
    { name: `复制微信号 · ${wechatId}`, copy: wechatId, icon: faWeixin },
    { name: `邮箱 · ${email}`, href: `mailto:${email}`, icon: faEnvelope },
    { name: `打开 Telegram 对话 · @${telegramUser}`, href: `https://t.me/${telegramUser}`, icon: faTelegram },
    { name: "哔哩哔哩 · 个人空间", href: "https://space.bilibili.com/327602853?spm_id_from=333.1007.0.0", icon: faBilibili },
    { name: "GitHub · wswle", href: "https://github.com/wswle", icon: faGithub },
    { name: "X · @wswlecn", href: "https://x.com/wswlecn", icon: faXTwitter },
    { name: "Facebook · 个人主页", href: "https://www.facebook.com/profile.php?id=61583470653456", icon: faFacebook },
    { name: "Instagram · @iamwlecom", href: "https://www.instagram.com/iamwlecom/", icon: faInstagram },
    { name: "TikTok · @iamwle_com", href: "https://www.tiktok.com/@iamwle_com", icon: faTiktok },
    { name: "YouTube · @IAMWLE", href: "https://www.youtube.com/@IAMWLE", icon: faYoutube },
];
