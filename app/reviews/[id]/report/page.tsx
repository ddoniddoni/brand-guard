import type { Metadata } from "next";
import { ReviewReportDocument } from "@/components/review/report/ReviewReportDocument";

export const metadata: Metadata = {
  title: "검수 리포트 - BrandGuard",
};

export default async function ReviewReportPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return <ReviewReportDocument reviewId={id} />;
}
