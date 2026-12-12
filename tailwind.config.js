/** @type {import('tailwindcss').Config} */
import typography from "@tailwindcss/typography";

export default {
    content: ["./src/**/*.{astro,html,js,jsx,md,mdx,ts,tsx}"],
    theme: {
        extend: {
            fontFamily: {
                body: ["system-ui", "PingFang SC", "Microsoft YaHei", "sans-serif"],
                sans: ["Chewy", "ZCOOL KuaiLe", "sans-serif"],
            },
            // 扩展自定义文本阴影 (Tailwind 原生暂不支持复杂的文本阴影)
            dropShadow: {
                title: "0 2px 4px rgba(0, 0, 0, 0.5)",
                text: "0 1px 2px rgba(0, 0, 0, 0.3)",
            },
            // 扩展字体大小 (fontSize)
            fontSize: {
                "title-base": "2em",
                "title-sm": "2.5em",
                "title-md": "3.5em",

                "subtitle-base": "1em",
                "subtitle-sm": "1.1em",
                "subtitle-md": "1.2em",

                "button-base": "0.9em",
                "button-sm": "1em",
                "button-md": "1.1em",
            },

            // 扩展自定义阴影以实现复杂的玻璃效果
            boxShadow: {
                // 对应原 .content 的阴影
                "glass-content":
                    "0 8px 32px 0 rgba(0, 0, 0, 0.4), 0 0 0 1px rgba(255, 255, 255, 0.1) inset, 0 0 100px 10px rgba(255, 255, 255, 0.05) inset",
            },
            // 定义关键帧动画
            keyframes: {
                fadeIn: {
                    from: {
                        opacity: "0",
                        transform: "translateY(10px)",
                    },
                    to: {
                        opacity: "1",
                        transform: "translateY(0)",
                    },
                },
            },
            // 定义动画工具类
            animation: {
                // 基础淡入 (1s)
                "fade-in": "fadeIn 1s ease-out forwards",
                // 长延迟淡入 (用于版权) - 延迟0.9s, 持续2.5s
                "fade-in-delay-2": "fadeIn 2.5s ease-out 0.9s forwards",
            },
        },
    },
    plugins: [typography],
};
