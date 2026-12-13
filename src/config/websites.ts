export const sites = [
    { name: "Apple", url: "https://www.apple.com/", category: "苹果服务", description: "查看 Apple 产品、配件和技术支持。", mark: "A", tone: "from-zinc-600 to-zinc-950" },
    { name: "iCloud", url: "https://www.icloud.com/", category: "苹果服务", description: "在线查看照片、云盘文件和备忘录。", mark: "iC", tone: "from-sky-400 to-blue-600" },

    { name: "Gmail · 添加邮箱", url: "https://accounts.google.com/b/0/AddMailService", category: "邮箱通信", description: "为现有 Google 账号添加 Gmail 邮箱。", mark: "G", tone: "from-red-500 to-rose-700" },
    { name: "网易 163 邮箱", url: "https://mail.163.com/", category: "邮箱通信", description: "收发邮件，管理联系人和附件。", mark: "163", tone: "from-rose-500 to-red-800" },
    { name: "PingMe", url: "https://messages.pingmeapp.net/", category: "邮箱通信", description: "在网页版查看短信和消息记录。", mark: "PM", tone: "from-cyan-500 to-blue-700" },

    { name: "ChatGPT", url: "https://chat.openai.com/", category: "AI 助手", description: "与 OpenAI 助手对话，写作和编程。", mark: "GPT", tone: "from-emerald-600 to-teal-800" },
    { name: "Gemini", url: "https://gemini.google.com/", category: "AI 助手", description: "用 Google AI 整理资料、分析图片。", mark: "GM", tone: "from-blue-500 to-purple-600" },
    { name: "Kimi", url: "https://www.kimi.com/", category: "AI 助手", description: "阅读长文档，提取重点并生成摘要。", mark: "K", tone: "from-blue-600 to-slate-950" },
    { name: "DeepSeek", url: "https://chat.deepseek.com/", category: "AI 助手", description: "用深度求索解答问题、梳理思路和编写代码。", mark: "DS", tone: "from-blue-500 to-indigo-700" },
    { name: "豆包", url: "https://www.doubao.com/chat/", category: "AI 助手", description: "与豆包对话，查资料、写文案和生成图片。", mark: "豆", tone: "from-sky-500 to-blue-700" },

    { name: "YouTube", url: "https://youtube.com/", category: "影音娱乐", description: "观看视频、直播和订阅频道。", mark: "YT", tone: "from-red-500 to-red-700" },
    { name: "哔哩哔哩", url: "https://www.bilibili.com/", category: "影音娱乐", description: "在 B 站追番、看视频和直播。", mark: "B", tone: "from-pink-400 to-rose-600" },
    { name: "Netflix", url: "https://www.netflix.com/", category: "影音娱乐", description: "在奈飞观看电影、剧集和纪录片。", mark: "N", tone: "from-red-600 to-red-950" },
    { name: "GoMusic", url: "https://music.unmeta.cn/", category: "影音娱乐", description: "导出音乐平台的歌单。", mark: "Go", tone: "from-fuchsia-500 to-violet-700" },

    { name: "句乐部", url: "https://julebu.co/", category: "学习效率", description: "通过造句和听写练习英语。", mark: "句", tone: "from-emerald-500 to-green-700" },
    { name: "Obsidian", url: "https://obsidian.md/", category: "学习效率", description: "用 Markdown 笔记建立个人知识库。", mark: "Ob", tone: "from-violet-500 to-indigo-800" },

    { name: "Cloudflare", url: "https://dash.cloudflare.com/", category: "云与域名", description: "管理 DNS、网站缓存和 Workers 部署。", mark: "CF", tone: "from-amber-500 to-orange-700" },
    { name: "DigitalPlat", url: "https://dash.domain.digitalplat.org/", category: "云与域名", description: "申请和管理 DigitalPlat 域名。", mark: "DP", tone: "from-sky-500 to-indigo-700" },
    { name: "NameSilo", url: "https://www.namesilo.com/", category: "云与域名", description: "查询、注册和续费域名。", mark: "NS", tone: "from-blue-600 to-indigo-900" },
    { name: "Vultr", url: "https://console.vultr.com/", category: "云与域名", description: "在控制台管理云服务器和存储。", mark: "V", tone: "from-cyan-500 to-blue-700" },

    { name: "IP111", url: "https://ip111.cn/", category: "网络工具", description: "对比不同地区检测到的出口 IP。", mark: "IP", tone: "from-teal-500 to-cyan-800" },
    { name: "Ping0", url: "https://ping0.cc/", category: "网络工具", description: "查询 IP 归属地和运营商信息。", mark: "P0", tone: "from-blue-500 to-emerald-700" },
    { name: "WHOER", url: "https://whoer.net/zh", category: "网络工具", description: "查看公网 IP、DNS 和浏览器信息。", mark: "W", tone: "from-slate-500 to-slate-900" },
    { name: "AdsPower", url: "https://www.adspower.net/", category: "网络工具", description: "创建和管理独立的浏览器环境。", mark: "AP", tone: "from-blue-500 to-indigo-800" },
    { name: "超实惠加速", url: "https://cshjc.net/", category: "网络工具", description: "查看网络加速服务与套餐。", mark: "CS", tone: "from-orange-500 to-rose-700" },
    { name: "老狗机场", url: "https://laogou.biz/", category: "网络工具", description: "查看网络线路和订阅方案。", mark: "LG", tone: "from-amber-600 to-stone-800" },

    { name: "SupayCard", url: "https://www.supaycard.com/", category: "支付交易", description: "查看虚拟卡和在线支付服务。", mark: "SP", tone: "from-violet-500 to-purple-800" },
    { name: "欧易 OKX", url: "https://www.okx.com/zh-hans", category: "支付交易", description: "查看数字资产行情和交易信息。", mark: "OK", tone: "from-neutral-600 to-neutral-950" },
];
