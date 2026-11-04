# 기술 선택 — U8 보고와 분석

> 입력: U1 `tech-stack-decisions.md`(TypeScript, Node, Fastify 5, React 19 + Vite + Cloudscape, Vitest, Playwright + axe, ESLint·Prettier — 그대로 유효), `construction/u8-reports-analytics/functional-design/`(Q2 A: PDF·PNG를 브라우저 안에서 바로 파일로, 보고 화면을 열 때가 아니라 내보내기를 누를 때 불러옴), 이 단계의 `performance-requirements.md`(NFR1.66, NFR1.67), `security-requirements.md`(NFR2.45).

## 결정

| 영역 | 선택 | 이유 |
|---|---|---|
| 서버 | 기존 스택 그대로(Fastify 라우트, U4~U7 입구, C12 순수 함수) | 새 의존 없음 |
| 화면 → 그림(PNG) | **html-to-image** 1.11.13 (MIT, 2026-11-04 `npm view`로 확인) | DOM을 SVG foreignObject로 그려 브라우저가 실제로 보인 CSS 그대로 그림(Cloudscape 모양 유지). 의존 없음. 바깥 연결 없음. `skipFonts: true`로 쓰고, CSP에 `img-src 'self' data:`가 필요하다(NFR2.45) |
| 그림 → PDF | **jsPDF** 4.2.1 (MIT, 같은 날 확인; 의존 @babel/runtime·fflate·fast-png) | 브라우저 안에서 PDF를 만들어 바로 내려받음(AC5.3.1). 그림을 A4 가로 쪽에 나눠 넣기만 쓴다(`html()`·글꼴 끼워 넣기·선택 의존 html2canvas·dompurify·canvg는 쓰지 않음). 지연 불러오기 조각 안에서 gzip 100KB 안팎 |
| Markdown·CSV | 직접 만든 순수 함수(의존 없음) | 형식이 작고, 수식 막기·따옴표 규칙을 시험으로 고정하기 쉬움(NFR2.42, NFR2.43) |
| 내려받기 | `Blob` + `URL.createObjectURL` + `<a download>` | 표준 브라우저 기능 |
| 불러오기 | `render.ts`를 `import()`로만 부르고, Rolldown `codeSplitting.groups`로 두 라이브러리를 이름 고정 조각 `report-export`에 모음 | 진입·보고 화면 묶음 크기 그대로, `check:bundle`이 이름으로 찾음(NFR1.67) |
| 차트 | 기존 U5 막대 방식(Cloudscape + 글자 값) | 새 차트 라이브러리 없음 |

## 고려했다가 버린 것

| 대안 | 버린 이유 |
|---|---|
| html2canvas | 2022년 뒤 새 버전이 없고 CSS를 스스로 다시 그려 Cloudscape 모양이 어긋나는 경우가 알려져 있음 |
| 브라우저 인쇄 창의 "PDF로 저장" | 요청자가 Q2에서 바로 내려받기(A)를 골랐음 — 한 단계 더 누름 |
| 서버의 헤드리스 브라우저(Playwright로 PDF) | 실행 의존이 무거움(브라우저 설치), Q2 C를 고르지 않음 |
| pdfmake·pdf-lib로 표를 직접 그림 | "화면과 같은 내용"(AC5.3.1)을 두 번 구현해야 함 |

## 확인

- 새 의존 둘은 `package.json` `dependencies`에 `~1.11.13`, `~4.2.1`로, `package-lock.json` 커밋. gzip 크기는 코드 생성 때 `check:bundle` 출력으로 기록한다(한계 NFR1.67). `npm audit`(높음 이상 0)은 CI Pipeline 단계에서 다룬다.
- 라이선스 MIT 둘 다 — 저장소 README의 사용 라이브러리 목록에 더한다.

## Assumptions & Open Questions

None.
