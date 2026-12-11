# BrandGuard

영상 대본, 광고 문구, 이미지 속 텍스트를 공개 전에 검수하는
브랜드 마케팅 콘텐츠 사전 검수 SaaS 포트폴리오입니다.

BrandGuard는 브랜드가 등록한 금지어와 표현 정책을 기준으로
대본과 OCR 문구에서 검토 후보를 찾아줍니다.
AI 이미지 분석은 API Key를 연결해 확장할 수 있으며,
최종 판단은 항상 마케팅 담당자가 내립니다.

**라이브 데모: https://brand-guard-virid-pi.vercel.app**

회원가입 없이 바로 써 볼 수 있습니다. 첫 화면의 **"샘플 캠페인으로 체험하기"**를
누르면 가상 브랜드의 대본과 광고 배너가 실제 OCR까지 거쳐 검수됩니다. 처음
방문하면 검수 기록에 샘플 2건이 미리 들어 있습니다. 모든 데이터는 방문한
브라우저에만 저장됩니다.

![샘플 캠페인 검수 데모](docs/demo.gif)

> BrandGuard는 사람의 의도, 사상, 정치 성향, 커뮤니티 소속을 판정하는 도구가
> 아니며, 콘텐츠를 자동으로 승인하거나 반려하지도 않습니다. 결과는 언제나
> **검토 후보**이고, 오탐이 있을 수 있다는 점을 화면과 리포트에 함께 표시합니다.

---

## 핵심 흐름

```text
정책 사전 등록 → 대본·광고 문구 붙여넣기 → 문장·줄 단위 분리 → 정책 매칭
→ 이미지 업로드 → Tesseract.js OCR → OCR 문구를 같은 사전으로 매칭
→ 후보별 판정(수정 필요 · 오탐 · 허용) → 수정 제안 적용 · 수정본 재검사
→ 검수 메모 · 리포트 저장 → 인쇄용 리포트 / PDF
```

## 화면

### 검수 작업 공간
원문에서 검출된 표현을 심각도 색으로 표시합니다. 오른쪽 목록에서 후보마다 근거
문장, 적용 정책, 수정 제안을 확인하고 판정합니다. 키보드만으로도 검토할 수
있습니다: ↑/↓ 이동, 1/2/3 판정, A 제안 적용.

![검수 작업 공간](docs/screenshots/01-review-workspace.png)

### 이미지 OCR 오버레이
OCR이 찾은 문구 영역을 이미지 위에 표시합니다. 영역, 추출 문구 목록, 후보 카드는
서로 선택이 연동됩니다. 잘못 인식된 문구는 그 자리에서 교정하면 바로 다시
검사됩니다.

![이미지 OCR 오버레이](docs/screenshots/02-ocr-overlay.png)

### 수정본과 재검사
수정 제안을 적용하면 원문과 수정본의 차이를 비교해서 보여줍니다. 수정본을 같은
사전으로 다시 검사해, 남은 후보와 수정 이후 다시 검사하지 않은 상태를 표시합니다.

![수정본 비교와 재검사](docs/screenshots/03-revision-diff.png)

### 정책 사전
표에서 정책을 고르면 오른쪽 패널에서 편집합니다. **매칭 미리보기**에 예시 문장을
넣으면 실제 매칭 엔진이 어디에 걸리는지 바로 보여줍니다.

![정책 사전과 매칭 미리보기](docs/screenshots/04-dictionary.png)

<table>
  <tr>
    <td width="50%"><img alt="검수 진행 단계" src="docs/screenshots/05-new-review.png" /><br /><sub>새 검수 · 분석 단계와 이미지별 OCR 진행률</sub></td>
    <td width="50%"><img alt="검수 기록" src="docs/screenshots/06-history.png" /><br /><sub>검수 기록 · 날짜별 묶음, 판정 진행, 심각도 분포</sub></td>
  </tr>
  <tr>
    <td width="50%"><img alt="인쇄용 리포트" src="docs/screenshots/07-report.png" /><br /><sub>인쇄용 리포트 · A4 인쇄 / PDF 저장</sub></td>
    <td width="50%"><img alt="다크 모드" src="docs/screenshots/08-dark-mode.png" /><br /><sub>다크 모드 · 리포트는 항상 밝은 화면으로 인쇄</sub></td>
  </tr>
</table>

<p align="center"><img alt="모바일 화면" src="docs/screenshots/09-mobile.png" width="300" /></p>

---

## 주요 기능

| 영역 | 기능 |
| --- | --- |
| 정책 사전 | 금지어·주의어, 카테고리 9종, 심각도 4단계, 매칭 방식 4종(포함·단어 일치·정규화·정규식), 사유와 대체 표현, 사용 켜기/끄기, 매칭 미리보기, 삭제 |
| 텍스트 검수 | 줄·문장 단위 분리, 원문 위치 하이라이트, 출처·심각도·미판정 필터 |
| 이미지 OCR | Tesseract.js(kor+eng) 브라우저 OCR, 진행률, 영역 오버레이와 확대, 신뢰도 표시, 문구 교정 후 재검사, 줄바꿈으로 나뉜 표현 검출 |
| 검토 | 후보별 판정(수정 필요·오탐·허용), 판정 진행률, 키보드 단축키, 상태 변경 기록 |
| 수정본 | 수정 제안 적용 또는 직접 입력, 원문과 수정본 비교, 수정본 복사, 재검사와 재검사 이후 변경 감지, 적용 취소 |
| 리포트 | 검수 메모 저장, Markdown 내보내기, 인쇄용 리포트(A4 / PDF) |
| AI 이미지 분석 | provider 구조(disabled · mock · server)와 연결 상태 화면. Mock 모드에서는 OCR 이후 참고용 시각 검토 후보를 만들어 이미지 위 점선 영역, 결과 화면, 인쇄 리포트에 표시. API Key는 서버 환경 변수로만 읽음 |

---

## 기술적으로 고민한 점

**원문 위치를 잃지 않는 정규화 매칭** ·
[normalize-text.ts](features/policy/normalize-text.ts),
[filter-engine.ts](features/policy/filter-engine.ts)

NFKC 변환, 소문자화, 공백 정리를 하면 문자열 길이가 바뀝니다. 그래서 정규화한
문자 하나하나가 원문의 몇 번째 글자에서 왔는지 기록하는 인덱스를 함께 만듭니다.
`무료  보장`처럼 공백이 여러 칸이어도, `무료보장`처럼 붙여 써도 원문의 정확한
위치를 하이라이트합니다.

- `단어 일치`는 앞뒤에 글자나 숫자가 붙지 않은 경우에만 찾습니다.
- 정규식은 패턴 길이와 검출 개수에 상한을 둡니다.
- 긴 표현 안에 포함되는 짧은 검출은, 심각도가 같거나 낮으면 하나로 합칩니다.

**OCR 줄바꿈 대응과 교정 후 재검사** ·
[analysis.ts](features/review/analysis.ts)

광고 이미지는 한 표현이 두 줄로 나뉘는 경우가 많습니다. 이웃한 OCR 영역을 이어
붙여 경계를 넘는 표현만 따로 검출하고, 그 후보를 두 영역 모두에 연결합니다.
담당자가 영역의 문구를 교정하면 그 이미지만 다시 분석하고, 사라진 후보의 판정은
정리합니다.

**수정본은 저장하지 않고 원문에서 다시 만듭니다** ·
[revision.ts](features/review/revision.ts)

수정본은 "원문 + 후보별 대체 표현"에서 매번 계산합니다. 그래서 원문과 수정본
비교가 정확하고, 대체 표현 하나만 취소해도 나머지는 그대로 유지됩니다. 재검사할
때 검사한 문장을 함께 저장해 두므로, 그 뒤로 수정본이 바뀌었는지 알 수 있습니다.

**상태 머신과 저장소 분리** ·
[state-machine.ts](features/review/state-machine.ts),
[local-review-store.ts](features/review/local-review-store.ts)

- 검수 상태는 `DRAFT → ANALYZING → COMPLETED → REVIEWED`, 실패 시 `FAILED → ANALYZING`
  으로만 이동하며, 이동할 때마다 상태 변경 기록이 남습니다.
- 검수 결과는 localStorage에 저장합니다.
- 업로드한 이미지는 내부 자료로 보고 IndexedDB에만 따로 저장합니다. 그래서
  localStorage에는 이미지 데이터가 들어가지 않습니다.

**결과 화면 상태 관리** ·
[result-state.ts](features/review/result-state.ts)

결과 화면은 `useReducer` 하나로 상태를 관리합니다. 판정이나 수정 같은 변경은 순수
함수로 작성해, 같은 함수를 화면 상태와 저장소에 똑같이 적용합니다.

**색 = 심각도인 디자인 시스템** · [DESIGN.md](DESIGN.md)

색상 토큰은 무채색 위주이고, 색은 심각도에만 씁니다. 후보 하나의 심각도 색을
`--sev` CSS 변수로 넘기면, 원문 하이라이트, OCR 영역, 카드, 분포 막대가 모두 같은
색을 씁니다. 다크 모드는 토큰 값만 바꿉니다. 인쇄용 리포트는 `.theme-light`로
항상 밝게 인쇄됩니다.

**AI 이미지 분석은 끄고 시작합니다** · [features/vision-ai/](features/vision-ai/)

기본은 `disabledVisionProvider`입니다. `VISION_AI_MODE`로 mock 또는 server
provider로 바꿀 수 있습니다. API Key는 서버 코드(`server-only`)에서만 읽고,
브라우저에는 연결 상태만 전달합니다.

분석은 Server Action(`analyzeReviewImagesAction`)으로만 실행하며, 입력은 Zod로
크기를 제한합니다. 이미지 원본은 `needsImageData`를 선언한 provider에만 보냅니다.
Mock provider는 픽셀을 보지 않고 OCR 영역의 위치, 크기, 신뢰도만으로 "혜택 문구 대비
조건 표기가 작은지" 같은 예시 후보를 결정적으로 만듭니다. 시각 검토 후보는 정책
후보와 따로 두고, 판정 진행이나 수정 적용에는 넣지 않습니다.

---

## 기술 스택

- **Next.js 16** (App Router) · **React 19** · **TypeScript**
- **Tailwind CSS v4** (CSS 변수 토큰) · lucide-react
- **React Hook Form + Zod** (검수 생성, 정책 편집 폼)
- **Tesseract.js 7** (브라우저 OCR, 필요할 때만 불러옴)
- 상태와 저장소: `useReducer`, `useSyncExternalStore`, localStorage, IndexedDB
- **Playwright** (E2E, README 스크린샷과 데모 GIF 생성)
- **Vercel** 배포

## 실행

```bash
npm install
npm run dev          # http://localhost:3000
```

환경 변수 없이 모든 기능이 동작합니다. AI 이미지 분석 provider를 바꾸려면 다음 서버
환경 변수를 설정합니다.

```bash
VISION_AI_MODE=mock                 # OCR 배치로 참고용 예시 후보를 만드는 mock provider
VISION_AI_MODE=server               # server provider 자리 (endpoint 연결은 확장 과제)
VISION_AI_API_KEY=...               # server 모드에서 필요, 서버에서만 읽음
```

## 테스트

```bash
npm run lint
npx tsc --noEmit
npm run test:e2e     # 프로덕션 빌드 후 Playwright E2E 16개 (mock 비전 서버 포함)
npm run screenshots  # README 스크린샷과 docs/demo.gif 다시 생성 (Python Pillow 필요)
```

E2E는 다음 흐름을 확인합니다.

- 정책 등록 → 대본 검수 → 필터와 판정 → 리포트 저장 → 검수 기록 확인
- 수정 제안 적용과 수정본 재검사
- 실제 Tesseract OCR 결과의 정책 매칭
- OCR 영역 연동, 문구 교정, 줄바꿈 검출
- 샘플 캠페인 실행
- 정책 패널 검증, 매칭 미리보기, 사용 끄기, 삭제
- 인쇄용 리포트, 폼 유효성 오류, AI 설정, 테마 전환
- `VISION_AI_MODE=mock` 서버(포트 3101)에서 AI 이미지 분석 실행, 저장, 리포트 반영

## 프로젝트 구조

```text
app/                  라우트 (reviews/new, reviews/[id], reviews/[id]/report,
                      dictionaries, history, settings/ai)
components/
  layout/             AppShell, PageHeader
  ui/                 Button, SegmentedControl, SeverityBadge, SeverityBar, AdaptiveSelect
  dictionary/         정책 표, 편집 패널
  review/             검수 생성 폼, 검수 기록, 결과 작업 공간(result/), 인쇄용 리포트(report/)
  ai/                 AI 연결 상태
features/
  policy/             정규화, 문장 분리, 매칭 엔진, 정책 스키마, 정책 저장소
  ocr/                Tesseract 클라이언트와 OCR 타입
  review/             분석, 판정, 수정본, 상태 머신, 검수 저장소, 리포트 내보내기
  vision-ai/          provider 인터페이스와 disabled · mock · server 구현
  demo/               샘플 캠페인과 첫 방문 샘플 기록
tests/e2e/            Playwright E2E
tests/screenshots/    README 이미지 생성 스크립트
```

## 알려진 한계

- **브라우저 저장소만 사용:** 정책 사전과 검수 기록은 방문한 브라우저에만
  저장됩니다. 계정, 조직, 공유, 서버 데이터베이스는 없습니다.
- **OCR 정확도:** 작은 한글, 장식 폰트, 낮은 대비, 복잡한 배경에서는 인식률이
  떨어집니다. 신뢰도가 낮은 결과는 다시 확인하라고 안내하고, 교정 기능으로
  보완합니다.
- **규칙 기반 매칭:** 등록한 표현과 패턴만 찾습니다. 의미가 비슷한 다른 표현이나
  맥락은 판단하지 않습니다.
- **AI 이미지 분석은 구조만 준비:** 실제 비전 모델 endpoint는 연결하지 않았습니다.
- **정책 사전은 하나:** 모든 검수에 같은 사전을 적용합니다.

## 향후 개선

- 서버 저장소(예: Supabase)와 조직별 정책 사전, 담당자 권한
- 한국어 광고 이미지 평가 세트로 OCR 제공자 비교(CLOVA OCR, Google Vision 등), Tesseract는 대체 수단으로 유지
- 브랜드 시각 정책 기반 AI 이미지 분석 provider 연결
- 정책 사전 가져오기/내보내기, 리포트 공유와 버전 비교

---

이 프로젝트는 개인 포트폴리오입니다. 샘플 브랜드 "노스스타"와 샘플 이미지는 모두
가상으로 만든 것입니다.
