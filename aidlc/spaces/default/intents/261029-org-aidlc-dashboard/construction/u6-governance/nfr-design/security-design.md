# 보안 설계 — U6 거버넌스

> 입력: `construction/u6-governance/nfr-requirements/`security-requirements.md(NFR2.32~NFR2.36, NFR5.8, NFR3.5, NFR4.4), `logical-components.md`, U1~U5 `security-design.md`(그대로 유효).

| 요구 | 설계 |
|---|---|
| NFR2.32 Origin | U1 전역 `onRequest` 훅(`http/app.ts`)이 GET·HEAD가 아닌 모든 요청에 본문 파싱 전에 이미 건다. U6은 고치지 않고 시험으로 쓰기 경로 넷(POST, PUT, DELETE 항목, DELETE 데모 구역)을 확인한다. 본문 종류는 Fastify 기본(JSON 파서만) → 그 밖은 415, U1 오류 처리기가 C1 모양으로 바꿈. 화면 `api.ts`의 DELETE는 본문과 `content-type` 없이 보낸다(빈 JSON 본문은 Fastify가 400) |
| NFR2.33 크기·키 | `POST`·`PUT` 라우트에 `{ bodyLimit: MAX_SMALL_BODY_BYTES }`(`src/shared/contracts/people.ts`). 본문 스키마는 모양만 본다(`type: object`, `entry: object`, `baseUpdatedAt: string | null`). Fastify 기본 Ajv는 `removeAdditional`·`coerceTypes`가 켜져 있어 거절 대신 조용히 지우거나 바꾸므로, 칸 검사는 모두 `validate.ts`가 한다: 글자 칸은 `typeof === 'string'`, 하니스 맵은 객체인지와 키가 하니스 여섯 중 하나인지(아니면 400 `unknown-harness`), 값 종류(boolean·string). 저장 객체는 `Object.create(null)` 뒤 알려진 키만 복사(`__proto__`가 반영되지 않음). 시험: 모르는 하니스 키 → 400 unknown-harness, `name: 123` → 400 |
| NFR2.34 글자·링크 | 화면은 JSX 글자 자식만. 링크는 `validate.ts`의 `toSafeHttpUrl`(WHATWG `URL`로 해석, 스킴 http:/https:, `username`·`password` 없음, ASCII만) — 저장 때 실패면 400, 읽을 때 실패면 비움. 런타임 정규식 없음(이름 겹침은 NFKC·소문자 Map, 버전 비교는 `split('.')` + `Number`) |
| NFR2.35 토큰 | `secretValues(settings.listSources().map(s => s.tokenEnvVar), env)`(U2 `secret-guard.ts`, U3와 같은 인수)를 요청마다 한 번 얻어 글자 칸 다섯(name, tool, description, docLink, pluginIds 값)에 `includes` 사전 검사 → 400 `{ field, reason: 'contains-token' }`. 안전망으로 `updateSection`이 던지는 `SecretInSettingsError`도 같은 400(field 없이 reason만)으로 바꾼다(U3 `routes.ts`와 같음). 오류·로그에 값 없음 |
| NFR2.36 로그 | `catalog-saved`(mode, action, entries, status, ms), `plugin-status-built`/`-slow`(projects, entries, lines, unknownLines, ms)만. 요청 로그는 U3 `route` 틀 |
| NFR5.8 조회 전용 | 판정은 스냅샷만 받는 순수 함수. 쓰기는 `store.ts` → U2 `updateSection` 하나. ESLint로 `child_process`·쓰기 fs·네트워크 금지. 화면에 설치·적용 버튼 없음 |
| NFR3.5 유지 | U2 C10 원자적 쓰기. 시험: 저장 → `startServer` 다시 → 같은 항목, 쓰기 실패 주입(읽기 전용 폴더) → 500 + 이전 값 |
| NFR4.4 데모 값 | 데모 조각 셋은 지어낸 이름·`docs.example.com`. 새 시험 `tests/u6-governance/server/demo-values.test.ts`가 `demo/plugin-catalog.json`, `demo/workspaces/orders/.claude/settings.json`, orders documentkb 색인의 URL 호스트가 example.com 계열뿐이고 이메일이 없음을 확인한다(`demo:audit:check`는 감사 기록 생성기 비교라 손대지 않음) |

## Assumptions & Open Questions

None.
