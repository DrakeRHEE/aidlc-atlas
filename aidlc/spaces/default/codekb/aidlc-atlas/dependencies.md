# 의존 관계 — AIDLC Atlas

> 기준: 커밋 `b4cb37940b37b5c6bff4e3844ded7fcf42c8e57e`. 바깥 의존은 `package.json`, 안쪽 의존은 import와 `eslint.config.js`의 `no-restricted-imports` 규칙이 근거다.

## 바깥 의존

### 실행 의존 (`dependencies`, 13개)

| 패키지 | 범위 | 쓰는 곳 | 비고 |
|---|---|---|---|
| fastify | `^5.12.8` | `src/server/http/app.ts`, 단위 `routes.ts` | |
| @fastify/static | `^10.1.8` | `src/server/http/app.ts` | |
| pino, pino-pretty | `^10.4.0`, `^13.2.0` | `src/server/log.ts` | |
| isomorphic-git | `^1.44.10` | `record-reader/git-history.ts`, `source-registry/git/sync.ts` | 동기화 중 받은 바이트의 약 6배 메모리(README "알려진 한계") |
| react, react-dom | `^19.3.1` | `src/web/**` | |
| @cloudscape-design/components | `^3.0.1407` | `src/web/**` | 차트 부품 포함, 미사용 |
| @cloudscape-design/global-styles | `^1.0.71` | `main.tsx`, `shell-context.tsx` | |
| react-markdown, remark-gfm | `^10.1.0`, `^4.0.1` | `src/web/u4-decisions-time/markdown/` 만 | ESLint로 이 폴더 밖 import 금지, `import()`로만 |
| html-to-image, jspdf | `~1.11.13`, `~4.2.1` | `src/web/u8-reports-analytics/export/render.ts` 만 | 같은 방식 |

### 개발 의존 (`devDependencies`, 22개)

Vite·plugin-react, TypeScript, ESLint(+typescript-eslint, react, react-hooks, config-prettier), Prettier, Vitest(+coverage-v8), jsdom, Testing Library 3종, Playwright(+axe), `@types/node`·`@types/react`·`@types/react-dom`, selfsigned. 버전은 `technology-stack.md`.

### 실행 중 바깥 접점

| 접점 | 방향 | 조건 |
|---|---|---|
| 기록 출처 폴더(샘플·로컬) | 읽기만 | 읽기 전용 fs, 실제 경로가 워크스페이스 안일 때만 |
| `~/.claude/plugins/installed_plugins.json` | 읽기만 | 로컬 출처일 때, 그 폴더 안 실제 경로만 |
| Git 호스팅(HTTPS) | 읽기(clone/fetch) | 실제 모드 + Git 호스팅 출처, 같은 출처로만 토큰, 프록시 미지원 |
| 앱 데이터 폴더 | 읽기·쓰기 | 저장소 밖, 700/600 |
| 브라우저 | 127.0.0.1만 | Host/Origin 검사 |

의존 점검: `npm run audit`(`npm audit --audit-level=high`)이 CI에서 따로 돈다. 이번 스캔은 오래된 의존(메이저 뒤처짐)을 확인하지 않았다(잠금 파일 미열람).

## 안쪽 의존 (모듈 경계)

```mermaid
flowchart TB
  subgraph WebSide["src/web 단위"]
    W1["web-u1"]
    W2["web-u2"]
    W3["web-u3"]
    W4["web-u4"]
    W5["web-u5"]
    W6["web-u6"]
    W7["web-u7"]
    W8["web-u8"]
  end
  AS["app-shell + api-client"]
  subgraph SharedSide["src/shared"]
    SC["contracts"]
    TR["time-rules index.ts"]
  end
  subgraph ServerSide["src/server"]
    RR["record-reader index.ts"]
    S3["u3 directory.ts C11"]
    S4["u4 index.ts"]
    S5["u5 index.ts"]
    S6["u6 index.ts"]
    S7["u7 index.ts"]
    S8["u8"]
  end
  W3 --> W1
  W3 --> W2
  W4 --> W1
  W4 --> W3
  W5 --> W3
  W6 --> W3
  W7 -->|"paths.ts만"| W3
  W7 -->|"paths.ts만"| W4
  W7 -->|"paths.ts만"| W5
  W7 -->|"paths.ts만"| W6
  WebSide --> AS
  W4 --> TR
  WebSide --> SC
  AS --> SC
  S3 --> RR
  S4 --> S3
  S4 --> RR
  S4 --> TR
  S5 --> S3
  S6 --> S3
  S7 --> S4
  S7 --> S5
  S8 --> S3
  S8 --> S4
  S8 --> S5
  S8 --> S6
  S8 --> S7
  S8 --> TR
  ServerSide --> SC
```

글 설명: 모든 화면 단위는 앱 틀과 api-client를 쓰고, 앞 번호 단위만 가져온다(U3 → U1·U2, U4 → U1·U3, U5·U6 → U3, U7 → U3~U6의 `paths.ts`만, U8은 다른 단위를 가져오지 않음; U4는 U1의 `IntentDetailHeader`, U3의 `slots.tsx`·`use-request.ts`를 쓰고, U3 대시보드는 U2의 store를 쓴다). 화면에서 시간 규칙을 쓰는 단위는 U4뿐이다. 모든 화면은 `src/shared`만 서버와 공유한다. 서버 단위는 record-reader의 `index.ts`, U3의 `directory.ts`, 뒤 단위가 앞 단위의 `index.ts`만 가져온다. 시간 계산은 `time-rules/index.ts`로만 들어간다.

### ESLint가 강제하는 규칙 (요약)

| 규칙 | 적용 범위 | 메시지 근거 |
|---|---|---|
| record-reader 안쪽 파일 import 금지(`index.ts`만) | 모든 TS | NFR11.1, NFR11.2 |
| record-reader 안에서 fs 모듈 import는 `safe-fs.ts`만 | `src/server/record-reader/**` | NFR5.1 |
| 쓰기용 fs는 `app-settings/`, `source-registry/git/`만 | `src/server/**` | |
| 예전 `org-directory` 경로 금지, U3 내부는 `directory.ts`만 | 서버 | BR24.1, BR25.1 |
| `new RegExp`/`RegExp()` 금지 | U3 등 지정 범위 | NFR2.19 |
| `time-rules` 안쪽 파일 금지 | 모든 TS | C12, NFR11.5 |
| 시계·전역(Date.now 등) 금지 | `time-rules/**`, `u5-cost/ledger/**`, `u6-governance/rules/**`, `u8-reports-analytics/calc/**` | NFR6.33 등 |
| 마크다운 패키지는 `web/u4-decisions-time/markdown/`에서만, 그 폴더는 `import()`로만 | 화면 | NFR9.11 |
| 내보내기 라이브러리는 `web/u8-reports-analytics/export/render.ts`만 | 화면 | NFR1.67 |
| 화면은 `src/server/**` import 금지 | `src/web/**` | |
| 앞 단위는 뒤 단위 import 금지(U1-U3 → U5, U1-U5 → U6, U1-U6 → U7, U1-U7 → U8) | 서버·화면 | NFR11.7, NFR11.8, BR60.1, NFR11.10 |
| 다른 단위는 U5/U6/U7 `index.ts`만 | 서버 | BR43.1, BR53.1 |

경계 규칙 자체는 `tests/u*/server/lint-boundaries.test.ts`가 ESLint를 직접 돌려 확인한다.

### 순환 참조

이번 스캔에서 순환 import는 보지 못했다(전체 그래프를 도구로 뽑지는 않았다). 단위 번호 순서 규칙이 서버·화면 모두 단방향을 강제한다.

## 이번 인텐트에서 의존이 바뀔 수 있는 곳

- 새 화면 단위(예: 추적 뷰, 히어로 대시보드)를 `src/web/u9-*`처럼 더하면 `eslint.config.js`의 단위 순서 규칙과 `vitest.config.ts`의 `include` 목록에 그 단위를 더해야 한다. 기존 단위(U3 대시보드 등)가 새 단위 부품을 직접 가져오는 것은 규칙상 금지되므로, C13 숫자 자리·등록으로 끼워야 한다.
- 새 기록 해석(`traceability.json`, build-and-test 결과)은 record-reader 안에만 두고, 다른 단위는 `IntentRecord`의 새 선택 필드로만 받는다.
- 차트는 `@cloudscape-design/components/<chart>` 하위 경로 import로 새 패키지 없이 가능하다. 차트 묶음 크기는 지금 `check:bundle`이 보지 않는다(첫 화면 크기 목표 없음, `vite.config.ts` 주석).
