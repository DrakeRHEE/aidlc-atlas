# 인프라 명세 — U18 숫자 카드·대시보드 재배치

> 입력: 이 단위의 `nfr-design/{performance-design.md, security-design.md, logical-components.md}`, `functional-design/functional-spec.md`, `inception/domain-design/components.md`(VisualKit·HierarchyScreens — 같은 웹 묶음), team.md Deployment(로컬 실행만, `127.0.0.1`, `npm start`).

## 배포 대상

새 인프라는 없다. U18은 화면 코드만 바꾼다 — 서버 코드·라우트·읽는 파일·쓰는 곳이 전부 그대로다(NFR2.181, 커밋 전 `git diff --name-only`에 `src/server/` 없음).

| 항목 | 값 |
|---|---|
| 실행 | `npm start`(빌드 + 실행), 바인딩 `127.0.0.1:4780`(바뀌지 않음) |
| 서버 경로 | 변경 없음(요청 추가 없음 — NFR1.181) |
| 읽는 곳·쓰는 곳 | 변경 없음. 브라우저 저장도 쓰지 않는다(NFR5.181) |
| 웹 묶음 | 진입 묶음 한도 709,610B 그대로. 순증가 목표 0B 이하, 실측을 코드 요약에 기록(NFR10.181) |
| 저장소에 더하는 파일(새 파일) | 화면 코드 2개(`SummaryLine.tsx`, `DetailedNumbers.tsx`)와 시험 폴더 — 샘플 데이터 추가 없음(NFR4.181) |
| 고치는 파일(서버 제외) | `MetricCard.tsx`·`HeroMetricCard.tsx`·`visual-kit.css`·`Dashboard.tsx`·교체 4곳·`messages.ts`·`scenes.ts`·`eslint.config.js`·`vitest.config.ts`·이동 대상 시험들 — 전체 목록은 `nfr-design/logical-components.md` 부품 지도 |
| CSP·Host/Origin 검사 | 바뀌지 않음. CSS는 기존 스타일시트에만(NFR2.181) |
| 비밀 값 | 없음 |
| 새 실행 의존 | 없음(NFR10.182) |

## 되돌리기

- 화면만 바꾸는 커밋이라 되돌리기는 직전 `main` 커밋 체크아웃 + 같은 실행 명령이다(team.md 기존 규칙). 데이터·설정 이행이 없어 되돌려도 남는 것이 없다.

## Assumptions & Open Questions

- [assumption] 컨테이너 쿼리는 빌드 도구(Vite) 설정 변경 없이 쓸 수 있다 — 표준 CSS라 번들러가 변환하지 않고 그대로 내보낸다.
