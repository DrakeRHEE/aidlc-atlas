# CI/CD 파이프라인 — U4 의사결정과 시간

> 입력: U1~U3 `infrastructure-design/cicd-pipeline.md`(흐름, 작업, 관문, 무료 시간, 기존 시험 고치기 원칙), `construction/u4-decisions-time/nfr-design/`(reliability-design.md의 vitest·lint 메모, security-design.md의 마크다운 시험), `infrastructure-specification.md`, team.md(Way of Working, Testing Posture).
>
> 흐름과 작업 두 개(`verify`, `audit`)는 그대로다. U4는 아래만 더한다.

## U4가 더하는 것

1. **의존 설치**: `npm install react-markdown@^10 remark-gfm@^4`(계획에 이름을 적은 명령). lock 갱신. 새 패키지와 하위 패키지의 license 필드가 MIT·ISC·BSD·Apache-2.0인지 lock에서 확인해 code-summary.md에 적는다. `npm run audit` 높음 이상 0.
2. **Vitest 설정**: `server` include에 `tests/u4-decisions-time/server/**/*.test.ts`(memory 제외)와 `tests/u4-decisions-time/web/**/*.test.ts`(DOM 없는 화면 쪽 순수 함수 시험, U3와 같은 방식), `web` include에 `tests/u4-decisions-time/web/**/*.test.tsx`, `memory` include에 `tests/u4-decisions-time/server/memory/**/*.test.ts`. 커버리지 `thresholds`에 `'src/shared/time-rules/**': { lines: 95 }`를 더하고 전체 `lines: 80`은 그대로(낮추지 않음). 시간 규칙 시험은 `server` 프로젝트(node)에서 돈다.
3. **ESLint**: time-rules 입구 제한, 마크다운 import 제한, `src/shared/time-rules/**`의 `Date.now`·인자 없는 `new Date()` 금지, `src/server/u4-decisions-time/**`의 RegExp 금지. 같은 파일에 걸리는 블록은 기존 패턴을 모두 다시 적는다(reliability-design.md 린트 메모). 린트 시험(금지 코드 조각이 오류가 나는지)을 하나 둔다.
4. **끝-끝 시험**: `tests/e2e/u4-decisions-time/`. 인텐트 상세 1초는 데모 워크스페이스의 고정 기록 인텐트 하나(orders/default checkout-redesign)로 잰다(큰 인텐트 5,000 항목 시간은 서버 통합 시험 NFR1.35가 잰다). 그래프 Tab·Enter, 표로 보기, 피드 펼치기, 찾기 1분 이야기(AC2.11.3), 산출물 [열기](256KB .md 꾸미기 500ms, 1MB 원문 글자), 마크다운 악성 입력(콘솔 CSP 위반 0), 라이트·다크 axe. 산출물 크기 시험용 파일(256KB·1MB .md)은 시험이 임시 폴더에 작은 AI-DLC 워크스페이스를 만들고, 페이지에서 U2 `POST /api/v1/sources`(같은 출처라 Origin 규칙 통과)로 로컬 출처로 등록한 뒤 실제 모드로 바꿔 연다. 끝나면 출처를 지우고 데모 모드로 되돌린다(저장소에 큰 파일을 넣지 않음, U2 끝-끝 시험과 같은 방식).
5. **묶음 크기 관문**: `vite.config.ts`에 `build.manifest: true`와 `build.rollupOptions.output.manualChunks`를 더해, `react-markdown`·`remark-gfm`과 그 하위 패키지(`node_modules`의 `react-markdown`, `remark-*`, `micromark*`, `mdast-*`, `unified`, `hast-*`, `unist-*`, `vfile*`, `property-information` 등 경로)를 이름이 `markdown`인 청크 하나로 모은다(동적 import라 첫 화면에 들어가지 않음). `scripts/check-bundle.mjs`(새 파일)는 `dist/web/.vite/manifest.json`을 읽어 (a) 이름 `markdown`인 청크 파일을 찾고 gzip 크기 ≤ 150KB, (b) 진입 청크(`isEntry`)의 정적 `imports`를 따라 닿는 청크 중에 `markdown` 청크가 없음(동적 `dynamicImports`로만 닿음)을 확인한다. 첫 화면 청크의 크기 비교는 하지 않는다(U4가 화면을 더해 정상적으로 커짐). `package.json`에 `check:bundle` 스크립트를 두고 `verify` 끝(`test:e2e`가 빌드한 뒤)에 `&& npm run check:bundle`로 잇는다.
6. **기존 시험 고치기**: U3 `hitHref` 인텐트 주소 변경, U1 탐색 [인텐트 상세] 링크 추가, record-reader 넓히기로 영향받는 U1~U3 시험은 기대값·주소만 바꾸고 확인 수를 줄이지 않는다.
7. **고정 시험 입력**: `tests/u4-decisions-time/fixtures/real-shape/`의 지어낸 실제 형식 조각(저장소에 커밋, 실제 기록 내용은 옮기지 않음 — project.md 금지 규칙). 일부러 깨진 줄과 공백 모양을 지켜야 하므로 이 폴더를 `.prettierignore`에 더한다(사람의 파일이지만 `lint`가 막히지 않게 하려면 필요, 기존 줄은 그대로). 대신 U4 시험 하나가 이 폴더의 모든 파일을 데모 검사와 같은 이메일·URL 허용 규칙(지어낸 이름, `example.com`)으로 검사한다.

## 관문 (U1~U3 표에 더함)

| 단계 → 관문 | 관문 |
|---|---|
| `npm test` | U4 시험 포함 통과 + 전체 줄 80% + time-rules 줄 95% |
| `npm run test:e2e` | U1~U4 끝-끝 통과, axe 심각·중대 0, 콘솔 CSP 위반 0 |
| `npm run lint` | U4 경계 규칙 |
| `npm run check:bundle` (verify 끝) | manifest의 `markdown` 청크 gzip 150KB 이하, 진입 청크의 정적 import로 닿지 않음 |
| `npm run audit` | 새 의존 포함 높음 이상 0 |

## 비밀 값

없음. `permissions: contents: read` 유지.

## 배포와 되돌리기

U1~U3 그대로. 저장 데이터가 없다.

## 무료 실행 시간

U4 시험이 `verify`를 약 1~2분 늘릴 것으로 본다. 푸시당 약 15~19분, 30번이면 약 570분으로 월 2,000분 안이다.

## Assumptions & Open Questions

None.
