"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Check, Loader2, Play, Sparkle, Sparkles, UploadCloud, X } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { useForm, useWatch } from "react-hook-form";
import { useRouter } from "next/navigation";
import { AdaptiveSelect } from "@/components/ui/AdaptiveSelect";
import { Button } from "@/components/ui/Button";
import {
  defaultDictionaryId,
} from "@/features/policy/mock-terms";
import {
  getDefaultPolicyTerms,
  getStoredPolicyTerms,
  subscribeToPolicyTerms,
} from "@/features/policy/local-policy-store";
import {
  getContentTypeLabel,
  getReviewChannelLabel,
} from "@/features/policy/labels";
import {
  createReviewWorkspace,
  type ReviewImageInput,
  updateStoredWorkspace,
} from "@/features/review/local-review-store";
import {
  reviewCreateSchema,
  type ReviewCreateInput,
} from "@/features/review/schema";
import type { Channel, ContentType } from "@/features/review/types";
import { extractImageTextWithTesseract } from "@/features/ocr/tesseract-client";
import { sampleCampaign } from "@/features/demo/sample-data";
import { cx } from "@/lib/utils";
import { applyVisionAnalysis, requestVisionAnalysis } from "@/features/vision-ai/client";
import { getVisionStatusLabel } from "@/features/vision-ai/labels";
import { canRunVisionAnalysis, type VisionConnection } from "@/features/vision-ai/types";

const contentTypes: ContentType[] = [
  "video_script",
  "ad_copy",
  "sns_caption",
  "web_banner",
  "image_only",
  "mixed",
];

const channels: Channel[] = [
  "instagram",
  "youtube",
  "tiktok",
  "web_banner",
  "push",
  "offline",
  "homepage",
  "newsletter",
];

const maxImageCount = 10;
const maxImageSizeBytes = 10 * 1024 * 1024;
const maxTotalImageSizeBytes = 30 * 1024 * 1024;

const reviewStages = [
  "콘텐츠 접수",
  "대본/문구 문장 분리",
  "브랜드 금지어 사전 매칭",
  "이미지 OCR 문구 추출",
  "OCR 문구 정책 검사",
  "검수 리포트 생성",
] as const;

const visionStage = "AI 이미지 분석 실행";

type ReviewProgressState = {
  imageCount: number;
  imageIndex: number;
  stage: number;
};

const initialProgress: ReviewProgressState = { imageCount: 0, imageIndex: 0, stage: 0 };

type UploadedImage = {
  file: File;
  id: string;
  previewUrl: string;
};

export function ReviewCreateForm({
  visionConnection,
}: {
  visionConnection: Pick<VisionConnection, "needsImageData" | "state">;
}) {
  const router = useRouter();
  const [images, setImages] = useState<UploadedImage[]>([]);
  const imagesRef = useRef<UploadedImage[]>([]);
  const [imageError, setImageError] = useState("");
  const [submitError, setSubmitError] = useState("");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const policyTerms = useSyncExternalStore(
    subscribeToPolicyTerms,
    getStoredPolicyTerms,
    getDefaultPolicyTerms,
  );
  const [progress, setProgress] = useState<ReviewProgressState>(initialProgress);
  const isVisionEnabled = canRunVisionAnalysis(visionConnection.state);
  const [ocrProgress, setOcrProgress] = useState(0);
  const form = useForm<ReviewCreateInput>({
    defaultValues: {
      brandName: "",
      channel: "instagram",
      contentType: "video_script",
      dictionaryId: defaultDictionaryId,
      originalText: "",
      title: "",
    },
    resolver: zodResolver(reviewCreateSchema),
  });
  const originalText =
    useWatch({ control: form.control, name: "originalText" }) ?? "";
  const selectedContentType =
    useWatch({ control: form.control, name: "contentType" }) ?? "video_script";
  const selectedChannel =
    useWatch({ control: form.control, name: "channel" }) ?? "instagram";
  const canStart = useMemo(
    () => originalText.trim().length > 0 || images.length > 0,
    [images.length, originalText],
  );

  useEffect(() => {
    return () => {
      revokeImagePreviews(imagesRef.current);
    };
  }, []);

  const replaceImages = (nextImages: UploadedImage[]) => {
    const nextPreviewUrls = new Set(
      nextImages.map((image) => image.previewUrl),
    );

    revokeImagePreviews(
      imagesRef.current.filter(
        (image) => !nextPreviewUrls.has(image.previewUrl),
      ),
    );
    imagesRef.current = nextImages;
    setImages(nextImages);
  };

  const handleImageChange = (files: FileList | null) => {
    const nextFiles = Array.from(files ?? []);
    const invalidFile = nextFiles.find(
      (file) => !["image/jpeg", "image/png", "image/webp"].includes(file.type),
    );

    if (invalidFile) {
      setImageError("이미지는 jpg, png, webp 파일만 업로드할 수 있습니다.");
      replaceImages([]);
      return;
    }

    if (nextFiles.length > maxImageCount) {
      setImageError(`이미지는 최대 ${maxImageCount}개까지 업로드할 수 있습니다.`);
      replaceImages([]);
      return;
    }

    const oversizedFile = nextFiles.find(
      (file) => file.size > maxImageSizeBytes,
    );

    if (oversizedFile) {
      setImageError("이미지 한 개의 크기는 10MB 이하여야 합니다.");
      replaceImages([]);
      return;
    }

    const totalSize = nextFiles.reduce((sum, file) => sum + file.size, 0);

    if (totalSize > maxTotalImageSizeBytes) {
      setImageError("이미지 전체 용량은 30MB 이하여야 합니다.");
      replaceImages([]);
      return;
    }

    setImageError("");
    setSubmitError("");
    replaceImages(
      nextFiles.map((file, index) => ({
        file,
        id: `${file.name}-${file.lastModified}-${index}`,
        previewUrl: URL.createObjectURL(file),
      })),
    );
  };

  const handleImageRemove = (imageId: string) => {
    replaceImages(images.filter((image) => image.id !== imageId));
  };

  const setContentRequiredError = () => {
    form.setError("originalText", {
      message: "대본/문구를 입력하거나 이미지를 하나 이상 업로드하세요.",
      type: "manual",
    });
  };

  const runReview = async (
    input: ReviewCreateInput,
    reviewImages: UploadedImage[],
  ) => {
    setIsAnalyzing(true);
    setOcrProgress(0);
    setProgress({ imageCount: reviewImages.length, imageIndex: 0, stage: 0 });
    setSubmitError("");

    try {
      await wait(250);
      setProgress((current) => ({ ...current, stage: 1 }));
      await wait(250);
      setProgress((current) => ({ ...current, stage: 2 }));
      await wait(200);

      const imageInputs: ReviewImageInput[] = [];

      for (const [index, image] of reviewImages.entries()) {
        setOcrProgress(0);
        setProgress((current) => ({ ...current, imageIndex: index, stage: 3 }));
        const [dataUrl, ocrResult] = await Promise.all([
          readFileAsDataUrl(image.file),
          extractImageTextWithTesseract(image.file, {
            onProgress: (progress) => setOcrProgress(progress),
            timeoutMs: 30_000,
          }),
        ]);

        imageInputs.push({
          dataUrl,
          fileName: image.file.name,
          ocrResult,
        });
      }

      setProgress((current) => ({ ...current, stage: 4 }));
      await wait(250);
      setProgress((current) => ({ ...current, stage: 5 }));

      const workspace = await createReviewWorkspace({
        images: imageInputs,
        input,
        reviewerName: "김민서",
        visionConnectionState: visionConnection.state,
      });

      if (isVisionEnabled && imageInputs.length > 0) {
        setProgress((current) => ({ ...current, stage: 6 }));
        try {
          const record = await requestVisionAnalysis(workspace, policyTerms, visionConnection);
          updateStoredWorkspace(workspace.reviewJob.id, (stored) =>
            applyVisionAnalysis(stored, record),
          );
        } catch {
          // Vision analysis is optional; the result page offers a rerun.
        }
      }

      router.push(`/reviews/${workspace.reviewJob.id}`);
    } catch (error) {
      setSubmitError(
        error instanceof Error
          ? error.message
          : "검수 결과를 저장하지 못했습니다. 다시 시도해 주세요.",
      );
      setIsAnalyzing(false);
    }
  };

  const handleSubmit = form.handleSubmit(
    async (input) => {
      if (!canStart) {
        setContentRequiredError();
        return;
      }

      await runReview(input, images);
    },
    () => {
      if (!canStart) {
        setContentRequiredError();
      }
    },
  );

  /** Fills the form with the sample campaign and runs it through real OCR. */
  const startSampleReview = async () => {
    setSubmitError("");
    setImageError("");

    try {
      const files = await Promise.all(
        sampleCampaign.images.map(async (image) => {
          const response = await fetch(image.path);

          if (!response.ok) {
            throw new Error(image.fileName);
          }

          const blob = await response.blob();
          return new File([blob], image.fileName, {
            lastModified: Date.now(),
            type: blob.type || "image/png",
          });
        }),
      );
      const sampleImages = files.map((file, index) => ({
        file,
        id: `${file.name}-${file.lastModified}-${index}`,
        previewUrl: URL.createObjectURL(file),
      }));

      form.reset(sampleCampaign.input);
      replaceImages(sampleImages);
      await runReview(sampleCampaign.input, sampleImages);
    } catch {
      setSubmitError("샘플 캠페인을 불러오지 못했습니다. 다시 시도해 주세요.");
    }
  };

  const enabledTerms = policyTerms.filter((term) => term.enabled);
  const lineCount = originalText ? originalText.split("\n").filter((line) => line.trim()).length : 0;

  return (
    <form
      className="grid min-w-0 lg:min-h-0 lg:flex-1 xl:grid-cols-[minmax(0,1fr)_380px]"
      noValidate
      onSubmit={handleSubmit}
    >
      <div className="flex min-w-0 flex-col gap-6 px-4 py-6 sm:px-6 lg:min-h-0 lg:px-8">
        <SampleCampaignStrip disabled={isAnalyzing} onStart={startSampleReview} />

        <section aria-labelledby="review-basics-heading" className="shrink-0">
          <SectionHeading id="review-basics-heading" title="기본 정보" />
          <div className="mt-3 grid gap-4 md:grid-cols-2 2xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)]">
            <Field label="검수 제목" error={form.formState.errors.title?.message}>
              <input
                aria-invalid={Boolean(form.formState.errors.title)}
                className="app-input h-10 w-full px-3 text-sm"
                placeholder="예: 여름 프로모션 대본 사전 검수"
                {...form.register("title")}
              />
            </Field>
            <Field label="브랜드명" error={form.formState.errors.brandName?.message}>
              <input
                aria-invalid={Boolean(form.formState.errors.brandName)}
                className="app-input h-10 w-full px-3 text-sm"
                placeholder="예: 노스스타"
                {...form.register("brandName")}
              />
            </Field>
            <Field label="콘텐츠 유형">
              <AdaptiveSelect
                label="콘텐츠 유형"
                onValueChange={(value) =>
                  form.setValue("contentType", value as ContentType)
                }
                options={contentTypes.map((contentType) => ({
                  label: getContentTypeLabel(contentType),
                  value: contentType,
                }))}
                value={selectedContentType}
              />
            </Field>
            <Field label="채널">
              <AdaptiveSelect
                label="채널"
                onValueChange={(value) => form.setValue("channel", value as Channel)}
                options={channels.map((channel) => ({
                  label: getReviewChannelLabel(channel),
                  value: channel,
                }))}
                value={selectedChannel}
              />
            </Field>
          </div>
        </section>

        <section
          aria-labelledby="review-text-heading"
          className="flex min-h-0 flex-1 flex-col"
        >
          <SectionHeading
            aside={
              <span className="text-xs tabular-nums text-[var(--color-muted)]">
                {originalText.length > 0
                  ? `${lineCount}줄 · ${originalText.length.toLocaleString("ko-KR")}자`
                  : "선택 사항 · 이미지만 검수할 수도 있습니다"}
              </span>
            }
            id="review-text-heading"
            title="검수할 텍스트"
          />
          <label className="mt-3 flex min-h-0 flex-1">
            <span className="sr-only">대본 또는 광고 문구</span>
            <textarea
              aria-invalid={Boolean(form.formState.errors.originalText)}
              className="app-input min-h-72 w-full resize-y px-4 py-3 text-sm leading-7 lg:h-full lg:min-h-64 lg:resize-none"
              placeholder={"영상 대본, 광고 문구, SNS 캡션을 붙여넣으세요.\n줄과 문장 단위로 나눠 정책 사전과 대조합니다."}
              {...form.register("originalText")}
            />
          </label>
          {form.formState.errors.originalText?.message ? (
            <p className="mt-2 text-xs text-[var(--color-risk-critical-text)]" role="alert">
              {form.formState.errors.originalText.message}
            </p>
          ) : null}
        </section>
      </div>

      <aside className="flex min-w-0 flex-col border-t border-[var(--color-hairline)] bg-[var(--color-surface-soft)] xl:min-h-0 xl:border-l xl:border-t-0">
        <div className="grid min-h-0 flex-1 content-start gap-6 px-4 py-6 sm:px-6 xl:overflow-y-auto">
          <ImageUploadPanel
            imageError={imageError}
            images={images}
            onImageChange={handleImageChange}
            onImageRemove={handleImageRemove}
          />

          <section aria-labelledby="review-dictionary-heading">
            <SectionHeading
              aside={
                <Link
                  className="text-xs text-[var(--color-muted)] underline-offset-4 hover:text-[var(--color-ink)] hover:underline"
                  href="/dictionaries"
                >
                  사전 관리
                </Link>
              }
              id="review-dictionary-heading"
              title="적용 정책 사전"
            />
            <div className="mt-3 rounded-[var(--radius-panel)] border border-[var(--color-hairline)] bg-[var(--color-panel)] px-4 py-3">
              <p className="flex items-center justify-between gap-3 text-sm">
                <span className="font-medium">기본 브랜드 정책 세트</span>
                <span className="rounded-full bg-[var(--color-surface-strong)] px-2 py-0.5 text-2xs font-medium">
                  {enabledTerms.length}개 정책 적용
                </span>
              </p>
              <p className="mt-1 text-xs text-[var(--color-muted)]">
                금지어 {enabledTerms.filter((term) => term.type === "forbidden").length} ·
                주의어 {enabledTerms.filter((term) => term.type === "caution").length} ·
                대본과 이미지 OCR 문구에 같은 사전을 적용합니다.
              </p>
            </div>
          </section>

          <p className="flex items-start gap-2 text-xs leading-5 text-[var(--color-muted)]">
            <Sparkles aria-hidden="true" className="mt-0.5 shrink-0" size={13} strokeWidth={1.8} />
            <span>
              {getVisionStatusLabel(visionConnection.state)} —{" "}
              {isVisionEnabled
                ? "이미지를 올리면 OCR 이후 시각 검토 후보를 참고용으로 추가합니다."
                : "대본/문구와 OCR 문구를 검사합니다."}{" "}
              <Link className="underline underline-offset-4 hover:text-[var(--color-ink)]" href="/settings/ai">
                {isVisionEnabled ? "설정 보기" : "연결 설정"}
              </Link>
            </span>
          </p>
        </div>

        <ReviewSubmitState
          hasImages={images.length > 0}
          stages={isVisionEnabled && images.length > 0 ? [...reviewStages, visionStage] : reviewStages}
          isAnalyzing={isAnalyzing}
          ocrProgress={ocrProgress}
          progress={progress}
          submitError={submitError}
        />
      </aside>
    </form>
  );
}

function SectionHeading({
  aside,
  id,
  title,
}: {
  aside?: ReactNode;
  id: string;
  title: string;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <h2 className="text-sm font-semibold" id={id}>
        {title}
      </h2>
      {aside}
    </div>
  );
}

function SampleCampaignStrip({
  disabled,
  onStart,
}: {
  disabled: boolean;
  onStart: () => void;
}) {
  return (
    <section
      aria-label="샘플 캠페인"
      className="flex shrink-0 flex-col gap-3 rounded-[var(--radius-panel)] border border-[var(--color-hairline)] px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-6"
    >
      <div className="flex min-w-0 flex-1 items-center gap-4">
        {/* eslint-disable-next-line @next/next/no-img-element -- small static sample thumbnail */}
        <img
          alt=""
          className="hidden h-10 w-[76px] shrink-0 rounded-md border border-[var(--color-hairline)] object-cover sm:block"
          src={sampleCampaign.images[0].path}
        />
        <p className="min-w-0 text-sm leading-6">
          <span className="font-semibold">처음 사용해 보시나요?</span>{" "}
          <span className="text-[var(--color-body)]">
            가상의 브랜드 노스스타의 대본과 광고 배너로 정책 매칭부터 OCR,
            수정본 작성까지 바로 체험해 보세요.
          </span>
        </p>
      </div>
      <Button disabled={disabled} onClick={onStart} variant="secondary">
        <Sparkle aria-hidden="true" size={15} strokeWidth={1.8} />
        샘플 캠페인으로 체험하기
      </Button>
    </section>
  );
}

function ImageUploadPanel({
  imageError,
  images,
  onImageChange,
  onImageRemove,
}: {
  imageError: string;
  images: UploadedImage[];
  onImageChange: (files: FileList | null) => void;
  onImageRemove: (imageId: string) => void;
}) {
  return (
    <section aria-labelledby="review-images-heading">
      <SectionHeading
        aside={
          <span className="text-xs tabular-nums text-[var(--color-muted)]">
            {images.length > 0 ? `${images.length}/${maxImageCount}장` : "선택 사항"}
          </span>
        }
        id="review-images-heading"
        title="이미지 OCR"
      />
      <label className="mt-3 flex cursor-pointer flex-col items-center justify-center rounded-[var(--radius-panel)] border border-dashed border-[var(--color-muted-soft)] bg-[var(--color-panel)] px-4 py-6 text-center transition-colors hover:border-[var(--color-ink)] focus-within:ring-2 focus-within:ring-[var(--color-info-border)]">
        <UploadCloud aria-hidden="true" className="text-[var(--color-muted)]" size={22} strokeWidth={1.8} />
        <span className="mt-2 text-sm font-medium">이미지 선택</span>
        <span className="mt-1 text-xs text-[var(--color-muted)]">
          jpg, png, webp · 최대 10개 · 개별 10MB · 전체 30MB
        </span>
        <input
          accept="image/jpeg,image/png,image/webp"
          className="sr-only"
          multiple
          onChange={(event) => onImageChange(event.target.files)}
          type="file"
        />
      </label>
      {imageError ? (
        <p className="mt-2 text-xs text-[var(--color-risk-critical-text)]" role="alert">
          {imageError}
        </p>
      ) : null}
      {images.length > 0 ? (
        <ul className="mt-3 grid gap-2">
          {images.map((image) => (
            <li
              className="flex min-w-0 items-center gap-3 rounded-lg border border-[var(--color-hairline)] bg-[var(--color-panel)] p-2 text-sm"
              key={image.id}
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- Local object URLs cannot use Next.js image optimization. */}
              <img
                alt={`${image.file.name} 미리보기`}
                className="size-12 shrink-0 rounded-md border border-[var(--color-hairline-soft)] object-cover"
                src={image.previewUrl}
              />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium">{image.file.name}</span>
                <span className="mt-0.5 block text-xs text-[var(--color-muted)]">
                  {formatFileSize(image.file.size)}
                </span>
              </span>
              <button
                aria-label={`${image.file.name} 제거`}
                className="inline-grid size-8 shrink-0 place-items-center rounded-full text-[var(--color-muted)] hover:bg-[var(--color-surface-soft)] hover:text-[var(--color-ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-info-border)]"
                onClick={() => onImageRemove(image.id)}
                type="button"
              >
                <X aria-hidden="true" size={15} strokeWidth={1.8} />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-xs leading-5 text-[var(--color-muted)]">
          업로드하면 브라우저에서 Tesseract.js OCR로 이미지 속 문구를 추출해 같은
          정책 사전으로 검사합니다.
        </p>
      )}
    </section>
  );
}

function ReviewSubmitState({
  hasImages,
  isAnalyzing,
  ocrProgress,
  progress,
  stages,
  submitError,
}: {
  hasImages: boolean;
  isAnalyzing: boolean;
  ocrProgress: number;
  progress: ReviewProgressState;
  stages: readonly string[];
  submitError: string;
}) {
  return (
    <div className="grid gap-3 border-t border-[var(--color-hairline)] px-4 py-4 sm:px-6">
      {isAnalyzing ? (
        <ol aria-label="검수 진행 단계" className="grid gap-1.5" role="status">
          {stages.map((label, index) => {
            const state =
              index < progress.stage ? "done" : index === progress.stage ? "active" : "pending";
            const isOcrStage = index === 3 || index === 4;
            const detail =
              isOcrStage && progress.imageCount === 0
                ? "이미지 없음"
                : index === 3 && state === "active"
                  ? `${progress.imageIndex + 1}/${progress.imageCount} · ${Math.round(ocrProgress * 100)}%`
                  : null;

            return (
              <li
                aria-current={state === "active" ? "step" : undefined}
                className={cx(
                  "flex items-center gap-2.5 text-xs",
                  state === "pending" ? "text-[var(--color-muted-soft)]" : "text-[var(--color-ink)]",
                  state === "active" && "font-medium",
                )}
                key={label}
              >
                <span aria-hidden="true" className="grid size-4 shrink-0 place-items-center">
                  {state === "done" ? (
                    <Check size={13} strokeWidth={2.4} />
                  ) : state === "active" ? (
                    <Loader2 className="animate-spin" size={13} strokeWidth={2.2} />
                  ) : (
                    <span className="size-1.5 rounded-full bg-current" />
                  )}
                </span>
                <span className="flex-1">{label}</span>
                {detail ? (
                  <span className="tabular-nums text-[var(--color-muted)]">{detail}</span>
                ) : null}
              </li>
            );
          })}
        </ol>
      ) : null}

      {submitError ? (
        <p className="text-sm leading-6 text-[var(--color-risk-critical-text)]" role="alert">
          {submitError}
        </p>
      ) : null}

      <Button className="w-full" disabled={isAnalyzing} size="lg" type="submit" variant="primary">
        {isAnalyzing ? (
          <Loader2 aria-hidden="true" className="animate-spin" size={16} strokeWidth={1.8} />
        ) : (
          <Play aria-hidden="true" size={16} strokeWidth={1.8} />
        )}
        콘텐츠 검수 시작
      </Button>
      {!isAnalyzing ? (
        <p className="text-center text-2xs text-[var(--color-muted)]">
          {hasImages ? "이미지 OCR에는 장당 몇 초가 걸립니다. " : ""}
          결과는 정책 매칭 후보이며 최종 판단은 담당자가 합니다.
        </p>
      ) : null}
    </div>
  );
}

function Field({
  children,
  error,
  label,
}: {
  children: ReactNode;
  error?: string;
  label: string;
}) {
  return (
    <label className="block min-w-0">
      <span className="text-xs font-medium">{label}</span>
      <span className="mt-1.5 block">{children}</span>
      {error ? (
        <span className="mt-1.5 block text-xs text-[var(--color-risk-critical-text)]">
          {error}
        </span>
      ) : null}
    </label>
  );
}

function readFileAsDataUrl(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.addEventListener("load", () => resolve(String(reader.result ?? "")));
    reader.addEventListener("error", () => reject(reader.error));
    reader.readAsDataURL(file);
  });
}

function revokeImagePreviews(images: UploadedImage[]) {
  images.forEach((image) => URL.revokeObjectURL(image.previewUrl));
}

function formatFileSize(size: number) {
  if (size < 1024 * 1024) {
    return `${Math.max(1, Math.round(size / 1024))}KB`;
  }

  return `${(size / (1024 * 1024)).toFixed(1)}MB`;
}

function wait(ms: number) {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms);
  });
}
