# 보안 설계 — U9 요구사항 추적

> 입력: `construction/u9-traceability/nfr-requirements/security-requirements.md`(NFR2.31~NFR2.36, NFR4.31, NFR5.31, NFR11.31), `observability-requirements.md`(NFR2.37), `construction/u9-traceability/functional-design/{rules.md BR90·BR92.2·BR93, frontend-components.md}`, 지금 코드 `src/server/record-reader/safe-fs.ts`(createSafeFs, OutsideRootError), `eslint.config.js`(record-reader·서버 단위 블록, 웹 블록, `react/no-danger`), `src/server/u8-reports-analytics/routes.ts`(querystring 스키마 + attachValidation 방식).

## 1. 읽기 경로 (NFR2.31, NFR2.32)

- readIntentTrace는 출처의 `createSafeFs(root)`로만 읽는다(실제 경로가 루트 밖이면 OutsideRootError → unsafe-path). 경로는 `intentDirRelative` + 정해진 조각(BR90.1)만 이어 만들고, 단위 폴더 이름은 `readdir` 결과에서 오며 '/'·'..'·빈 이름·숨김(.으로 시작)은 버린다.
- 한도 상수 넷: `MAX_TRACE_FILE_BYTES = 1MB`, `MAX_SUMMARY_BYTES = 2MB`, `MAX_TRACE_FILES = 200`, `MAX_INTENT_TRACE_BYTES = 16MB`. 읽기는 performance-design 1절 하나의 경로: `openInside` → `handle.stat().size` → 크면 too-large, 아니면 `handle.read(0, min(size, 한도 + 1))`(파일보다 큰 버퍼를 만들지 않음) → 읽은 길이가 한도를 넘으면 too-large(stat과 실제 크기가 달라도 넘지 않음) → finally close. 시험: stat 크기와 실제 크기가 다른 대역.
- record-reader 블록의 쓰기 fs 금지 규칙은 새 `trace.ts`에도 그대로 걸린다(같은 폴더).

## 2. 경로 입력 (NFR2.33)

- 세 경로 모두 fastify querystring 스키마(`additionalProperties: false`)와 `attachValidation` → 400 `INVALID_INPUT`(details.fields 이름만).
- `path`는 정규식·512자·정해진 kind를 경로 안에서 다시 확인하고(스키마 패턴만 믿지 않음), 사슬의 `byPath` Map 조회에만 쓴다. 파일 경로로 바꾸는 코드가 없다(시험: 경로 형태 nodePath → 404, 파일 읽기 대역 호출 0).
- `intentKey`는 지금 스냅샷의 인텐트 Map 조회로만 확인(없으면 404).

## 3. 응답·로그 (NFR2.35, NFR2.37)

- readIssues의 filePath는 워크스페이스 기준 경로에서 인텐트 폴더 접두를 떼어 만들고, 접두가 맞지 않으면(예상 밖) 파일 이름만 남긴다 — 절대 경로·출처 루트가 나가지 않는다.
- 세 경로 모두 `reply.header('cache-control', 'no-store')`.
- 로그 줄(trace-built 등)은 수와 ms만. 경로 로그는 http-boundary 규칙(경로 틀).

## 4. 화면 (NFR2.34, NFR2.36)

- 모든 기록 글자는 React 글자 자식 또는 속성 값(`title`)으로만. `dangerouslySetInnerHTML` 없음(ESLint `react/no-danger`가 이미 막음).
- 상태·kind·reason은 정해진 문구 키 표로만 바꾸고 모르는 값은 "알 수 없음" 문구(값을 문구 키로 쓰지 않음).
- 화면 요청은 지난 api-client(같은 출처 `/api/v1`)로만. CSP 바뀜 없음.

## 5. 경계 (NFR5.31, NFR11.31)

- ESLint: `src/server/u9-traceability/**` 블록 — record-reader는 `index.ts`로만, U4·U5·U6·U7·U8 서버 폴더 금지, U3는 `directory.ts`만, 쓰기 fs·네트워크·child_process 금지(지난 서버 단위 블록과 같은 목록). `src/server/u9-traceability/chain/**`는 순수 계산이라 시계(`Date.now` 등)와 fs 금지 블록을 더한다.
- `src/web/u9-traceability/**`는 지난 웹 블록(다른 단위 화면 파일 금지)에 든다.
- 경계 린트 시험 `tests/u9-traceability/server/lint-boundaries.test.ts`: (가) u9 서버에서 `record-reader/trace.ts` 직접 → 오류, (나) u9 서버에서 `u4-decisions-time/index.ts` → 오류, (다) chain/에서 `Date.now()` → 오류, (라) u9 화면에서 `u4-decisions-time/IntentDetailPage.tsx` → 오류.

## 6. 샘플 데이터 (NFR4.31)

- 세 인텐트의 trace 파일은 지어낸 값. 저장소 검사 시험 `tests/u9-traceability/server/demo-trace-data.test.ts`가 `demo/workspaces/**/traceability.json`·`build-and-test-summary.md`에서 이메일 꼴(`@` + 도메인), 전화번호 꼴, 실제 사람 이름 목록(지난 저장소 검사 시험의 금지 목록)을 찾아 0건인지 본다.
