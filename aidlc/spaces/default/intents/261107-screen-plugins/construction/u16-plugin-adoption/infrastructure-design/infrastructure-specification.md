# 인프라 명세 — U16 플러그인 카탈로그·적용 현황

> 입력: 이 단위의 `nfr-design/{performance-design.md, security-design.md, scalability-design.md, reliability-design.md, logical-components.md}`, `functional-design/functional-spec.md`, `inception/domain-design/components.md`(AidlcPluginCatalog·PluginAdoption·GovernanceScreens — 같은 Node 프로세스·웹 묶음), `inception/contract-design/contract-summary.md`(C32·C33·C34), team.md Deployment(로컬 실행만, `127.0.0.1`, `npm start`).

## 배포 대상

새 인프라는 없다. U16은 기존 거버넌스 서버에 스냅샷 파생 판정과 응답 둘(C32 새 GET 경로, C33 확장), 화면에 탭 넷을 더한다 — 전부 기존 프로세스 안.

| 항목 | 값 |
|---|---|
| 실행 | `npm start`, 바인딩 `127.0.0.1:4780`(불변) |
| 서버 경로 | 새 GET `/aidlc-plugins`(C32 — GET만, 쓰기 경로 없음), 기존 `/plugin-status`(+`/cell`)에 `kind` 질의 추가(C33), `Governance.aidlcAdoption` 모듈 게이트(C34). 쿼리 없는 `/plugin-status` 응답은 바이트 동일 |
| 읽는 곳·쓰는 곳 | 불변 — 판정 입력은 전부 U15가 읽어 둔 스냅샷(새 파일 읽기 없음, `security-design.md` 3절 해시 불변 시험으로 증명). 쓰기 없음 |
| 캐시 | 기존 스냅샷 캐시 슬롯에 지연 메모 필드(첫 aidlc 요청 때 계산, 슬롯 버림 정책 공유 — nfr-design M-1). 프로세스 메모리뿐, 외부 저장 없음 |
| 웹 묶음 | 진입 한도 709,610B 그대로(지금 704,860B, 여유 4,750B). 탭 본문은 새 지연 청크 `governance-plugins`(vite 그룹 `src/web/u6-governance/plugins-tabs/` + `check-bundle.mjs` `CHART_CHUNKS` 한도 61,440B 제안·실측 확정) — 기존 화면 코드가 청크로 빠지므로 진입은 줄거나 중립(실패 조건: 한도) |
| 저장소에 더하는 파일(새) | `src/server/u6-governance/adoption/judge.ts`(판정 순수 함수 — `rules/**` 글롭 밖, NFR11.162; **시계 읽기 금지 린트 블록(`eslint.config.js` `u6ClockSelectors`)의 `files`에 `src/server/u6-governance/adoption/**/*.ts`를 추가**해 순수성을 린트로도 강제하고, `lint-boundaries.test.ts`에 그 적용 확인 케이스 1개 — 검토 M1), `src/web/u6-governance/plugins-tabs/`(탭 본문), 시험 폴더 `tests/u16-plugin-adoption/{server,web}/`·`tests/e2e/u16-plugin-adoption/` — 샘플 데이터 추가 없음(NFR4.161, U15가 7상태 완비) |
| 고치는 파일(요지) | `src/server/u6-governance/index.ts`(슬롯 메모 필드·C33 조립)·`routes.ts`(kind 스키마)·`src/shared/contracts/plugins.ts`(열거 추가)·웹 `PluginsPage.tsx`·`GovernanceSlots.tsx`·`messages.ts`·설정 화면·`vite.config.ts`·`scripts/check-bundle.mjs`·`vitest.config.ts`·`eslint.config.js`(검토 M1)·`tests/u6-governance/fixtures/synth-governance.ts`(SynthOptions 선택 파라미터 — 기존 호출 불변은 기존 u6 시험이 그대로 통과함으로 확인)·`tests/u6-governance/server/memory/governance.memory.test.ts`(2,000×50 케이스 추가 — 검토 m2) — 전체는 `nfr-design/logical-components.md`와 FD 4절 |
| CSP·Host/Origin·비밀 값·새 의존 | 불변·없음. 새 경로도 기존 Fastify 등록 틀(닫힌 스키마, `additionalProperties:false`) 그대로 |

## 되돌리기

- 직전 `main` 커밋 체크아웃 + 같은 실행 명령(team.md). 데이터 이행 없음 — 판정은 파생 값이라 옛 버전으로 돌아가면 새 경로·탭과 함께 그냥 사라진다(양방향 안전). 캐시는 프로세스 재시작으로 비워진다.

## Assumptions & Open Questions

- 없음.
