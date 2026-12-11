import type { Metadata } from "next";
import { Providers } from "@/app/providers";
import "./globals.css";

const description =
  "영상 대본, 광고 문구, 이미지 속 텍스트를 브랜드 정책 사전 기준으로 검수하는 콘텐츠 사전 검수 SaaS 포트폴리오입니다.";

export const metadata: Metadata = {
  description,
  metadataBase: new URL(
    process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : "http://localhost:3000",
  ),
  openGraph: {
    description,
    images: [{ alt: "BrandGuard 검수 작업 공간", height: 630, url: "/og.png", width: 1200 }],
    locale: "ko_KR",
    siteName: "BrandGuard",
    title: "BrandGuard · 브랜드 콘텐츠 사전 검수",
    type: "website",
  },
  title: { default: "BrandGuard", template: "%s · BrandGuard" },
  twitter: { card: "summary_large_image" },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko" className="h-full antialiased" suppressHydrationWarning>
      <body className="flex min-h-full flex-col">
        <script
          dangerouslySetInnerHTML={{
            __html: `
try {
  const storedTheme = window.localStorage.getItem("brandguard.theme");
  const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  const theme = storedTheme === "dark" || storedTheme === "light" ? storedTheme : prefersDark ? "dark" : "light";
  document.documentElement.dataset.theme = theme;
} catch {}
`,
          }}
        />
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
