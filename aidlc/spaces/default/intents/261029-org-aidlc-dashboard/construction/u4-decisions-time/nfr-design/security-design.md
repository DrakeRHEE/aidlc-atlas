# 보안 설계 — U4 의사결정과 시간

> 입력: `construction/u4-decisions-time/nfr-requirements/security-requirements.md`(NFR2.23~NFR2.28, NFR5.6), `construction/u4-decisions-time/functional-design/rules.md`(BR26.5, BR30.2, BR31.2, BR32.1, BR34), `logical-components.md`, U1~U3 `nfr-design/security-design.md`.

## U1~U3에서 이어받는 것

| 요구 | U4에서 |
|---|---|
| U1 CSP | 실제 값은 `default-src 'self'; script-src 'self'; font-src 'self' data:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'`(img-src는 default-src 'self'를 따름). U4는 CSP를 넓히지 않는다. 그래서 마크다운의 바깥 이미지는 브라우저가 막는다. 다만 U4는 그 전에 이미지를 아예 그리지 않는다(대체 글자) — CSP는 두 번째 방어다 |
| U3 NFR2.17 로그 모양 | 공용 요청 로그는 경로 틀(`route`)만. U4 경로도 query(q)·경로 변수(intentKey = 로컬 경로가 들 수 있음)가 로그에 남지 않는다 |
| U3 NFR2.16 입력 길이 | 거르기 값 4096자, 날짜, page 규칙을 U4 스키마에 그대로 |
| U1 BR5.5 / `react/no-danger` | 그대로 |

## U4 요구별 설계

| 요구 | 설계 |
|---|---|
| NFR2.23 마크다운 | `markdown/SafeMarkdown.tsx`: `<ReactMarkdown remarkPlugins={[remarkGfm]} urlTransform={safeUrl} components={{ a: SafeLink, img: ImageAsText }}>`. `rehype-raw` 없음, `skipHtml` 없음 → 원문 HTML 노드는 글자로 보인다(react-markdown 기본). `makeSafeUrl(currentPath, outputPaths)`가 돌려주는 `safeUrl(url)`(현재 산출물 경로와 그 인텐트 stageOutputs 집합을 닫아 둠): (1) HTML 엔티티를 푼다(react-markdown이 넘기는 값은 이미 풀려 있으나 한 번 더 확인) (2) 제어 문자·탭·줄바꿈을 모두 지우고 앞뒤 공백 제거 (3) `^[a-z][a-z0-9+.-]*:`이면 소문자 스킴이 `http:`·`https:`일 때만 그대로, 아니면 `''`(링크 없음) (4) `//`로 시작하면 `''` (5) `#`로 시작하면 그대로(패널 안 이동) (6) 그 밖은 상대 링크: 먼저 `#조각`과 `?질의`를 떼고(질의는 버림), 퍼센트 디코딩(실패하면 `''`), `\`→`/`, 산출물 폴더 기준 `posix.normalize`, 결과가 루트 밖(`..`로 시작)이거나 목록에 없으면 `''`, 있으면 앱 안 주소 `/intents/<intentKey>?output=<인코딩한 path>`(조각은 버림 — 다른 문서의 제목 이동은 하지 않음). 인텐트 상세 화면은 `?output=`을 읽어 그 산출물 패널을 연다(`?event=`와 같은 주소 규칙, logical-components.md). `SafeLink`: href가 `''`면 `<span>`(글자), http(s)면 `target="_blank" rel="noopener noreferrer"`, 앱 안 주소면 앱 틀 라우터의 `followHandler`(U1 `router.ts`)로 이동. `ImageAsText`: `[이미지: <alt>]` 글자만. .md가 아니면 `<pre>` 글자. 256KB 초과 .md도 `<pre>` + 안내(NFR1.40) |
| NFR2.24 산출물 열기 | 처리기: (1) query `path` 문자열 4096자 (2) intentKey로 스냅샷 인텐트를 찾고 `stageOutputs`(리뷰 사본 포함)의 경로 `Set`에 **정확히** 있는지 확인, 없으면 404(고정 문장, path 되풀이 없음) (3) 그 출처의 워크스페이스 루트로 만든 `createSafeFs`의 **`openInside`**(실제 경로가 루트 안인지 확인, 밖이면 `OutsideRootError` — 평범한 `open`은 쓰지 않음) → `fstat` → `truncated = size > 1MB`, 읽을 길이 = min(size, 1MB) (4) truncated면 1MB 지점부터 뒤로 최대 3바이트 가며 UTF-8 이어지는 바이트(`10xxxxxx`)가 아닌 첫 위치를 찾아 그 위치 **앞까지**만 쓴다(글자 시작 바이트 앞에서 자름). 시험: 심볼릭 링크로 밖을 가리키는 산출물 → 404, 한글 2MB 파일의 끝 글자가 깨지지 않음 (5) `TextDecoder('utf-8', { fatal: false })` (6) 머리글 `cache-control: no-store`(U1 nosniff 그대로). 링크가 밖을 가리키면 safe-fs가 `OutsideRootError` → 404 |
| NFR2.25 글자로만 | 피드·상세·찾기 결과·그래프 `<text>`는 JSX 글자 자식. `\n` 두 글자는 `split('\\n')`한 조각 사이에 `<br/>`를 넣어 보인다(문자열을 HTML로 바꾸지 않음) |
| NFR2.26 찾기 입력 | Fastify 스키마: `q` maxLength 200, 거르기 값 maxLength 4096, `from`·`to` `^\d{4}-\d{2}-\d{2}$`, `page` 1~10000, `kind` enum(A, R, a, D, RV). 처리기가 `from > to`면 400. 400 본문은 `details.fields: [{ field, reason }]`만(U3와 같은 도우미). 정규식 생성 없음(U3 린트 규칙을 `src/server/u4-decisions-time/**`에도 건다) |
| NFR2.27 로그 | U4 로그 줄 `timeline-built`(debug)·`timeline-slow`(warn)는 `{ entries, events, ms }`만. 오류는 U1 공용 처리(500은 이름·code만). 개인 정보 시험(U3 privacy-log와 같은 방식)에 U4 경로를 더한다 |
| NFR2.28 의존 | `react-markdown`·`remark-gfm`을 `dependencies`에, 버전은 lock으로. 코드 생성이 `npm view <pkg> license`와 lock의 새 패키지 license 필드를 확인해 code-summary.md에 적는다 |
| NFR5.6 읽기만 | BR34 읽기와 `/outputs/content`는 `createSafeFs`(읽기 함수만). 시험: 읽기 전후 해시 |

## 데이터 흐름

```mermaid
flowchart LR
  SNAP[스냅샷: auditEntries·stageOutputs·state] --> TL[이벤트 만들기: 순수 함수]
  C11[U3 C11 사람 연결] --> TL
  TL --> IDX[이벤트 색인 하나]
  IDX --> API[U4 API: 스키마·고정 오류 문장]
  WS[(워크스페이스 파일)] -->|safe-fs, 목록 안 경로만, 1MB| API
  API -->|JSON, no-store| UI[화면: 글자로만]
  UI -->|동적 import| MD[마크다운: HTML은 글자, http(s)만 링크, 이미지 없음]
```

<!-- Text fallback: 스냅샷과 U3의 사람 연결로 순수 함수가 이벤트를 만들어 색인 하나에 둔다. U4 API는 스키마로 검사하고 고정 오류 문장만 돌려주며, 산출물은 목록 안 경로만 safe-fs로 1MB까지 읽어 no-store JSON으로 준다. 화면은 모든 원문을 글자로 그리고, 마크다운은 따로 불러온 구성 요소가 HTML을 글자로 두고 http(s) 링크만 살리며 이미지는 그리지 않는다. -->

## Assumptions & Open Questions

None.
