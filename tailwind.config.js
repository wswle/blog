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
            boxShadow: {
                "glass-content":
                    "0 8px 32px 0 rgba(0, 0, 0, 0.4), 0 0 0 1px rgba(255, 255, 255, 0.1) inset, 0 0 100px 10px rgba(255, 255, 255, 0.05) inset",
            },
        },
    },
    plugins: [typography],
};
