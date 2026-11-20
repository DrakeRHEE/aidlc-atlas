# 기술 선택 — U45 u45-briefing-export-diff

> 입력: 이 단위 기능 설계, `aidlc/spaces/default/codekb/aidlc-atlas/technology-stack.md`, team.md Code Style(실행 의존은 허락한 것만)

## 1. 새 의존: 없음 (NFR7.451)

| ID | 요구 | 판정 기준 |
|---|---|---|
| NFR7.451 | 새 실행·개발 의존이 없다. 보고 PDF·PNG는 지금 `html-to-image`·`jsPDF`(U8 `report-export` 청크)를 그대로 쓴다. 화면은 React·Cloudscape(`ExpandableSection`, `Container`, `Header`)와 visual-kit `TintedBadge`다. Markdown 이스케이프는 U8 `escapeMarkdownText`다. | `package.json`·`package-lock.json` 차이 0줄 |

## 2. 쓰는 기존 구성

- 첫 조회는 앱 셸 `useResource`(U30)다. `useResource`에는 다시 조회 기능이 없으므로, generating일 때의 1초 다시 조회는 보고 절이 가진 타이머 하나와 `apiGet`으로 한다(NFR1.454). 보고 절은 U44 `use-briefing.ts`를 가져오지 않는다(새 청크 경로에서 `briefing` 청크를 빼기 위함, 요청자 Q2 A).
- 차이 계산은 서버의 캐시 슬롯(`entries`·`createdMs`)을 읽기만 한다. 직전 묶음의 가명표는 LRU를 갱신하지 않는 읽기로 읽는다(NFR2.455). 새 저장소는 없다.
- 보고 절 청크는 `vite.config.ts` 그룹 하나(`isAnomaliesModule`의 `report/` 제외 포함)와 `check-bundle.mjs` 상수 한 벌·금지 청크 목록으로 더한다(U43 `glossary` 선례, NFR8.452).
