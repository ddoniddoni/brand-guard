import type { Metadata } from "next";
import { AppShell } from "@/components/layout/AppShell";
import { PageHeader } from "@/components/layout/PageHeader";
import { ReviewCreateForm } from "@/components/review/ReviewCreateForm";
import { getVisionProviderSetup } from "@/features/vision-ai/provider";

export const metadata: Metadata = { title: "새 콘텐츠 검수" };

export const dynamic = "force-dynamic";

export default function NewReviewPage() {
  const { connection } = getVisionProviderSetup();

  return (
    <AppShell activePath="/reviews/new">
      <div className="lg:flex lg:h-full lg:min-h-0 lg:flex-col">
        <PageHeader
          description="영상 대본, 광고 문구, SNS 캡션과 이미지 속 텍스트를 브랜드 정책 사전 기준으로 검사합니다."
          title="새 콘텐츠 검수"
        />
        <ReviewCreateForm
          visionConnection={{ needsImageData: connection.needsImageData, state: connection.state }}
        />
      </div>
    </AppShell>
  );
}
