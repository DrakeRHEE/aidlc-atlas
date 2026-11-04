# CI/CD 파이프라인 — U3 계층과 사람

> 입력: U1 `infrastructure-design/cicd-pipeline.md`(흐름, 작업, 관문, 무료 시간), U2 `infrastructure-design/cicd-pipeline.md`(가짜 Git 서버, Vitest 프로젝트), `construction/u3-hierarchy-people/nfr-design/`(logical-components.md의 설정 변경, reliability-design.md NFR9.7), `infrastructure-specification.md`, team.md(Way of Working, Testing Posture).
>
> 흐름(로컬 검사 → 스쿼시 병합 → 푸시 → Actions 확인 → 태그)과 작업 두 개(`verify`, `audit`)는 U1·U2 그대로다. U3은 아래만 더한다.

## U3가 더하는 것

1. **Vitest 설정**: `vitest.config.ts`의 `server` include에 `tests/u3-hierarchy-people/server/**/*.test.ts`(memory 폴더 제외), `web` include에 `tests/u3-hierarchy-people/web/**/*.test.tsx`, `memory` include에 `tests/u3-hierarchy-people/server/memory/**`를 더한다. 루트 커버리지 하나, `lines: 80` 그대로(낮추지 않음).
2. **끝-끝 시험**: `tests/e2e/u3-hierarchy-people/`(Playwright `testDir: tests/e2e` 그대로). 이 시험들은 U1·U2 시험과 같은 `E2E_DATA_DIR`를 한 실행 안에서 함께 쓰므로, 저장하는 시험은 **데모 모드 구역(`*-demo`)에만** 저장하고 끝에서 원래대로 되돌린다(조직 지정은 [자동으로 되돌리기], 매핑표는 [데모 매핑표 처음으로]). 그래서 시험 순서와 관계없이 대시보드 숫자가 같다. 대시보드 3초, 화면 이동 1초, 트리 키보드, 검색 combobox, 조직 지정·되돌리기, 매핑표 연결, U3 화면 여섯 개의 라이트·다크 axe.
3. **기존 시험 고치기**: 대시보드가 `/`, 탐색이 `/explore`로 옮겨 가며 U1 `skeleton.spec.ts`, U2 `ingestion.spec.ts`, U1 화면 시험 중 첫 화면 가정, 공용 요청 로그 줄 기대값(`path` → `route`)을 고친다. 경로·필드 이름만 바꾸고 `expect` 수를 줄이지 않는다(NFR9.7). 같은 Bolt 안에서 하고 `npm run verify`가 끝까지 통과해야 병합한다.
4. **합성 기록**: 설계 한계 규모의 스냅샷은 시험 안에서 메모리 객체로 만든다(파일을 쓰지 않음, 저장소에 커밋하지 않음).
5. **데모 매핑표 검사**: U1 데모 검사 시험(`demo-data.test.ts`)은 `demo/workspaces/` 아래만 훑으므로, U3 시험 `tests/u3-hierarchy-people/server/demo-mapping.test.ts`가 `demo/people-mapping.json`을 따로 읽어 같은 이메일·URL 허용 규칙(지어낸 이름·`example.com`만, NFR4.3)으로 검사한다. 데모 매핑표의 cloneId가 U2 데모 감사 기록 파일 이름과 맞는지도 시험한다.
6. **개인 정보 로그 시험**: `ATLAS_LOG_LEVEL=debug`로 돌리는 서버 시험 하나가 검색·저장·400·409 뒤 로그에서 시험 이름·이메일 0건을 확인한다(NFR2.17).
7. **의존**: 새 실행 의존 없음. 개발 의존도 더하지 않을 계획이며, 더하면 `npm run audit` 높음 이상 0 유지(NFR9.9).

## 관문 (U1·U2 표에 더함)

| 단계 → 관문 | 관문 |
|---|---|
| `npm test` | U3 시험 포함 Vitest 통과 + 전체 줄 커버리지 80% 이상 |
| `npm run test:e2e` | U1·U2·U3 끝-끝 통과, axe 심각·중대 0(라이트·다크) |
| `npm run lint` | ESLint 경계: `org-directory/` import 금지(옮김 확인), U3 내부 파일은 C11 창구로만, `src/server/u3-hierarchy-people/`의 `new RegExp(` 금지, 쓰기용 fs 금지(U2) |
| `npm run audit` | 높음 이상 0 |

## 비밀 값

없음. U3은 비밀 값을 쓰지 않는다. `permissions: contents: read` 유지.

## 배포와 되돌리기

U1·U2 그대로. U3 구역 파일은 데이터 폴더에 남고 이전 버전은 무시한다.

## 무료 실행 시간

U3 시험이 `verify`를 약 1분 늘릴 것으로 본다(성능 시험은 메모리 합성 스냅샷이라 빠름). 푸시당 약 14~17분, 30번이면 약 510분으로 월 2,000분 안이다.

## Assumptions & Open Questions

None.
