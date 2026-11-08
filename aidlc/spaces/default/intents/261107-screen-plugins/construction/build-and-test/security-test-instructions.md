# 보안 시험 안내 — AIDLC Atlas 화면·플러그인 인텐트

> 입력: U15~U21 `nfr-requirements/security-requirements.md`·`nfr-design/security-design.md`, `inception/requirements-analysis/requirements.md`(NFR2·NFR4·NFR5), project.md Forbidden, team.md(127.0.0.1).

## 입력 검사·응답 규칙

| 무엇 | 시험 |
|---|---|
| 닫힌 질의 스키마(`additionalProperties: false`) + `kind` enum, 400/404 | U16 `plugin-status-aidlc.test.ts`(kind 아님 400, kind/id 어긋남 404), U21 `spread-route.test.ts`(`from`·`to` 400, 모르는 종류 404, timeZone 400) |
| `intentKey` 검사(기존 `checkKey`) | U17 `stages-route.test.ts` |
| `no-store`·409 재시도 | 각 단위 라우트 시험(기존 규칙 재사용) |

## 조회 전용 증명 (NFR5)

| 무엇 | 시험 |
|---|---|
| 요청 전후 출처 파일 SHA-256 동일(플러그인 폴더·`harness.json`·도장·`stage-graph.json`) | U16 `adoption-agreement.test.ts`, U17 `stages-route.test.ts`, U21 `spread-route.test.ts` |
| 설치·합성·활성화 경로 부재, `/aidlc-plugins`는 GET만(실제 등록물 조회) | U16 라우트 시험 + 화면 버튼 부재 e2e(AC5.4.3·FR5.6) |
| `child_process`·직접 파일 읽기 금지(판정·접기·귀속 순수 파일) | 기존 ESLint 경계 + `tests/u6-governance/server/lint-boundaries.test.ts`(U16 `adoption/` 시계 금지 케이스 포함) |

## 출력 취급·데이터 (NFR2.x, NFR4)

| 무엇 | 시험 |
|---|---|
| 기록 글자는 React 글자 자식만(`dangerouslySetInnerHTML` 없음) | ESLint + 각 화면 웹 시험 |
| 로그에 플러그인 이름·경로·조직 이름 없음 | 각 단위 코드 검토에서 확인(로그 무추가) |
| 실제 사내 데이터 금지 — 샘플은 전부 지어낸 값(`demo-*`, `example.com`) | `npm run demo:audit:check`(verify 안) + U15/U16 저장소 검사 시험(AC13.1.4) |
| CSP 완화 없음·위반 감시 | 끝-끝 공용 CSP 헬퍼(`tests/e2e/helpers/csp.ts`) + 콘솔 감시(`problems.ts` — 4xx/5xx 포함) |
| `127.0.0.1` 바인딩 | 서버 설정 불변(기존 시험) |

## 의존 취약점

- `npm run audit` — high 이상 0건이어야 한다(CI에서 별도 잡으로도 돈다).

## Assumptions & Open Questions

- 없음.
