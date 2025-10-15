import type { Config } from "tailwindcss";

export default {
    content: ["./src/**/*.{ts,tsx}"],
    theme: {
        extend: {
            fontFamily: {
                sans: ["var(--font-poppins)", "sans-serif"],
            },
            colors: {
                u: {
                    red: "#b8131a",    // rojo UCASAL
                    blue: "#0b3c8c",    // azul UCASAL
                    navy: "#0a2a5a",    // azul oscuro
                    gray: {
                        50: "#f7f8fb",
                        100: "#eef2f7",
                        200: "#e3e8f0",
                    },
                },
            },
            boxShadow: {
                card: "0 8px 24px rgba(10,42,90,0.08)"
            },
            borderRadius: {
                xl2: "1.25rem",
            },
        },
    },
    plugins: [],
} satisfies Config;
