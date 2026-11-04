# CI/CD 파이프라인 — U6 거버넌스

> 입력: U1~U5 `infrastructure-design/cicd-pipeline.md`(흐름, 작업, 관문, 무료 시간, 기존 시험 고치기 원칙), `construction/u6-governance/nfr-design/`(reliability-design.md의 vitest·고정 입력·조립 옵션, logical-components.md의 ESLint 블록, security-design.md의 데모 값 시험), `infrastructure-specification.md`, team.md(Way of Working, Testing Posture).
>
> 흐름과 작업 두 개(`verify`, `audit`)는 그대로다. U6은 아래만 더한다. 새 의존 설치는 없다.

## U6가 더하는 것

1. **Vitest 설정**: `server` include에 `tests/u6-governance/server/**/*.test.ts`와 `tests/u6-governance/web/**/*.test.ts`(DOM 없는 순수 함수), `server` exclude에 `tests/u6-governance/server/memory/**`, `web` include에 `tests/u6-governance/web/**/*.test.tsx`, `memory` include에 `tests/u6-governance/server/memory/**/*.test.ts`. 커버리지 `thresholds`에 `'src/server/u6-governance/rules/**': { lines: 95 }`(전체 80, time-rules 95, u5 ledger 95 그대로). 시험 파일과 프로젝트: `server/{validate,store,match,representative,status,versions,documents,routes,index,privacy-log,demo-values,lint-boundaries,record-reader-ext,directory-ext}.test.ts`·`server/perf.test.ts` → `server`, `server/memory/governance.memory.test.ts` → `memory`, `web/*.test.tsx` → `web`, `web/i18n.test.ts` → `server`.
2. **ESLint**: logical-components.md 경계 규칙 — `src/server/u6-governance/**` 블록(쓰기 fs·`child_process`·네트워크·전역 fetch·런타임 RegExp 금지, U1~U5 제한 다시 적음), `rules/**` 시계 금지, 앞 단위(U1~U5 서버, `src/web/**`) 블록에 `u6Whole`, U7·U8용 `u6Internals`. 린트 시험(U5 `lint-boundaries.test.ts` 방식).
3. **고정 시험 입력**: 저장소에 고정 파일을 두지 않는다. `tests/u6-governance/fixtures/workspaces.ts`가 시험 안 임시 폴더에 워크스페이스(설정 모양 여럿, 깨진 JSON, harness.json, installed_plugins.json 있음·없음, isomorphic-git 커밋으로 만든 표식 이력, 클론 둘, Kiro 폴더, 문서 색인)를 만든다. 합성 스냅샷 `synth-governance.ts`(시드 고정). 그래서 `.prettierignore`는 고치지 않는다(`demo/`는 이미 빠짐).
4. **데모 조각**: `demo/plugin-catalog.json`(저장소 `demo/` 바로 아래, 문서 링크 `https://docs.example.com/...`), `demo/workspaces/orders/.claude/settings.json`과 orders `documentkb/index.json`(지어낸 값, **URL을 넣지 않는다** — `demo/workspaces` 안의 URL은 U1 `demo-data.test.ts`가 `https://github.com/demo-*`만 허용하므로). `demo-values.test.ts`가 카탈로그 링크 호스트가 example.com 계열·이메일 없음을 확인.
5. **끝-끝 시험**: `tests/e2e/u6-governance/governance.spec.ts`. 데모로 플러그인 화면 1초(NFR1.55), 카탈로그 등록 → 다시 시작해도 유지(AC4.1.1: 이 확인만 끝-끝이 아니라 서버 통합 시험 `store.test.ts`가 맡는다 — 같은 임시 데이터 폴더로 `startServer`를 두 번 띄워 등록 → 닫기 → 다시 띄워 그대로인지 본다. 끝-끝은 등록 뒤 새로 고침해도 보이는 것까지), 이름 비움 → 칸 아래 문구·다른 입력 유지(AC4.1.2), 삭제 확인 [취소]·[삭제]와 포커스(AC4.1.3), 적용 현황 orders × jira-sync '● 켜짐 (Claude Code)'·figma-handoff '◐ 설치됨·꺼짐'·confluence-publish '○ 미적용', insights '? 확인 불가'와 이유 펼치기(AC4.2.1~AC4.2.3), 설치·적용 버튼 0개(AC4.2.4), 버전 탭 분포, 프로젝트 상세 '플러그인 켜짐 1/4'·버전 배지, 사내 문서 화면과 인텐트 상세 두 묶음·빈 스페이스 문구(AC4.3.1~AC4.3.3), 데모 기본값으로 되돌리기, 라이트·다크 axe 심각·중대 0, 확인 불가 칸이 있을 때 표 위 한 줄(NFR6.56). 정리: `beforeEach`와 `afterEach` 둘 다에서 `DELETE /api/v1/catalog?scope=demo-section`(데모 기본값으로 되돌리기)을 부르고, 실제 모드 구역을 쓰는 시험은 두지 않는다(U2·U5 끝-끝과 같은 방식).
6. **기존 시험**: 조사한 바로는 데모 `settings.json`·색인 추가와 U2 record-reader·U3 directory 넓히기(더하기만)로 영향받는 시험이 지금 없다. 코드 생성 때 `npm test`로 확인하고, 생기면 기대값만 고친다(확인 수 유지).

## 관문 (U1~U5 표에 더함)

| 단계 → 관문 | 관문 |
|---|---|
| `npm test` | U6 시험 포함 통과 + 전체 줄 80% + 경로 기준(time-rules 95, u5 ledger 95, u6 rules 95) |
| `npm run test:e2e` | U1~U6 끝-끝 통과, axe 심각·중대 0 |
| `npm run lint` | U6 경계 규칙 |
| `npm run check:bundle` | 그대로 |
| `npm run audit` | 그대로(새 의존 없음) |

## 비밀 값

없음. `permissions: contents: read` 유지. 시험은 토큰 변수 값을 시험 안에서만 만든다.

## 배포와 되돌리기

U1~U5 그대로. 카탈로그는 앱 데이터 폴더에 남는다(저장소 밖).

## 무료 실행 시간

U6 시험이 `verify`를 약 1~2분 늘릴 것으로 본다. 푸시당 약 17~22분, 30번이면 약 660분으로 월 2,000분 안이다.

## Assumptions & Open Questions

None.
