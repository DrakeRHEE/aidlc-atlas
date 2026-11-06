# CI/CD 파이프라인 — U14 화면 다듬기·동작 수정

> 입력: `construction/u14-polish-fixes/nfr-design/{performance-design.md, security-design.md, logical-components.md}`, `construction/u14-polish-fixes/functional-design/{functional-spec.md, frontend-components.md 7절}`, `inception/domain-design/components.md`, `inception/contract-design/contract-summary.md`, `.github/workflows/ci.yml`, `package.json` `verify`.

## 1. 파이프라인은 그대로

새 job·비밀 값·권한이 없다. 로컬 `npm run verify`가 병합 전 검사, 푸시 뒤 GitHub Actions가 Node 22·24에서 같은 `verify`를 다시 돈다(team.md). `ci.yml`을 고치지 않는다.

## 2. `npm run verify` 안에서 새로 도는 검사

| 검사 | `verify` 단계 | NFR |
|---|---|---|
| ESLint: title.ts·list-model.ts React 금지(지난 웹 금지 그대로 포함), U3 서버 블록이 progress.ts에 걸림 | lint | NFR11.51, NFR9.52 |
| 경계 린트 시험(React 금지 오류, 지난 웹 금지 유지) | test | NFR11.51 |
| 진행률 셈(SKIP·S·대소문자·목록 없음)·경로(400 벡터·no-store·모르는 key 빠짐)·규모(첫 호출 200ms, 이후 50ms) | test + `progress.ts` 95% | NFR1.51, NFR2.51, NFR2.52 |
| 제목·필터 수·진행률 key·글자 순수 함수 | test + `title.ts`·`list-model.ts` 95% | NFR6.52, NFR6.51 |
| 화면 시험(설정 메뉴, 제목, 이름·경로 링크, 필터 접힘, 진행률·늦은 응답, 상대 시간·툴팁·틱 하나, 배지, 카드, 스켈레톤, 아바타, 막대 색, 마크업 글자, 파비콘 SVG 글자) | test | NFR1.52~1.54, NFR2.53, NFR2.54, NFR3.51, NFR3.52 |
| 설정 시험(u14 include, 경로 기준 20) | test | NFR9.51, NFR9.52 |
| 문구 키 짝 시험(새 키 ko·en 모두)·형식 시험(보이는 시각이 앱 언어·브라우저 시간대, 고정 ko-KR 없음) | test | NFR8.51 |
| 등록 기본값 단위 시험(`topBarOrder`·`titleKey` 없는 등록 → 지난 칸 순서·메뉴 글자 제목) | test | NFR7.52 |
| 경로 시험의 로그 단언(진행률 요청 로그 줄에 key 값 없음) | test | NFR2.55 |
| 빌드 시험(`dist/web/index.html`의 `assets/favicon-<hash>.svg` 링크와 그 파일 존재) | test(빌드 뒤) | NFR2.54 |
| 끝-끝 `polish.spec.ts`(설정 메뉴 키보드, 제목, 파비콘 200, 첫 화면 콘솔 0건, 목록 이동·필터·진행률, axe 라이트·다크, CSP 0건) + 지난 끝-끝(시연 장면 8, 기대값만 바뀐 것) | test:e2e | NFR1.52, NFR1.55, NFR3.51, NFR7.51 |
| 진입 묶음 전체 한도(709,610B) — U14 증가 5,000B는 코드 요약 점검 | check:bundle | NFR10.51 |

- 순서: 코드 생성 첫 단계에서 실제 빌드(`npm run serve`)로 첫 화면 콘솔 오류 원인 확인과 U14 전 진입 바이트 측정, 그다음 `vitest.config.ts`.
- 검사로 잡지 않는 것: 실제 사내 데이터 금지(NFR4.51)는 코드 리뷰와 지난 저장소 검사, 새 실행 의존 0개(NFR10.52)는 코드 요약에서 `package.json`·`package-lock.json` 변경이 없음을 확인, 코드 위치(NFR11.52)는 코드 리뷰.
- `polish.spec.ts`의 axe는 라이트·다크를 테마별 시험으로 나눈다(U11 시간 초과 선례, 3579e3e).
- 규모 시험은 beforeAll 180초, 시험마다 60초. 코드 생성 뒤 `npm run verify` 전체 소요 시간을 재서 코드 요약에 남기고, CI 한도 30분의 절반(15분)을 넘으면 알린다.
- 바뀌는 기존 시험 기대값(설정 메뉴를 여는 단계·aria-checked, 상대 시간 글자, 진행률 글자, 이름 링크 주소, 필터 펼침, 사이드바 링크 수, 카드·배지·아바타·스켈레톤 구조)은 값만 고치고 단언 수를 줄이지 않으며 이유를 코드 요약에 남긴다(team.md).

## 3. 실패 때

로컬 `verify`가 실패하면 커밋하지 않는다. CI만 실패하면 다음 작업 전에 고친다(fix-forward). 시간 한도는 `process.env.CI === 'true'`면 두 배.
