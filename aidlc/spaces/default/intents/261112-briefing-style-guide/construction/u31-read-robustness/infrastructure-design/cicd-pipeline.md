# 전달 파이프라인 — U31 u31-read-robustness

> 입력: `construction/u31-read-robustness/nfr-design/performance-design.md`(진입 측정 세 지점과 구간 규칙, perf 새 파일, vitest·vite 설정), `security-design.md`(경계 B1~B3, 시험 S1~S11), `reliability-design.md`(R1~R10), `observability-design.md`(O1~O4), `logical-components.md`(LC1~LC18, 3절 시험 배치), `inception/domain-design/components.md`, `construction/u31-read-robustness/functional-design/functional-spec.md`(9절 시험 범위), `inception/contract-design/contract-summary.md`, 지금 설정(`.github/workflows/ci.yml` verify 제한 45분, `package.json` scripts), deferred-backlog의 CI 시간 행(U46 푸시 실행 43595385753: Node 22 27분 17초, Node 24 21분 23초).

CI 설정 파일은 바꾸지 않는다.

## 1. 파이프라인 모양 (지금 그대로)

1. 로컬에서 `npm run verify`를 돌린다.
2. `npx -y node@22 scripts/check-bundle.mjs`로 진입·`read-settings`·`anomalies`를 다시 잰다(진입 여유가 1,000B보다 작아질 수 있으면 반드시).
3. `main`에 작업 단위 커밋과 기록 커밋을 하나씩 만들고 `origin`에 푸시한다.
4. GitHub Actions 세 작업이 녹색이어야 한다. 실패하면 다음 단위 커밋 전에 `CI fixes: ...`로 고친다.

## 2. 단계와 판정 기준

| 단계 | 명령 | 이 단위에서 확인하는 것 | 실패하면 |
|---|---|---|---|
| 기준선 | 코드를 고치기 전 `npm test`, `npm run test:e2e`, `npm run build` + check-bundle(Node 26·22) | 시험 수(2,531)·줄 커버리지(97.17%)·e2e 수(187), 진입 "전" Node 22 704,918B, 바뀔 시험 파일의 `expect(` 수, `grep -c "message:" eslint.config.js`(47), PATH_TARGETS 57, perf 7파일 | 기준선이 녹색이 아니면 손대지 않고 알린다 |
| 러너 등록 | `vitest.config.ts` include 세 줄·perf include·server exclude | 단위 한정 명령이 빈 폴더에서 "no test files", 시험을 쓴 뒤 실제로 찾음 | 고친다 |
| 묶음 등록 | `vite.config.ts`의 `read-settings` 청크 이름 묶음, `scripts/check-bundle.mjs`의 `READ_SETTINGS_*` 상수와 경로 목록, `check-bundle.d.mts`, U13 check-bundle 시험의 목록 기대값(단언 수 유지) | 바꾼 뒤 build + check-bundle에서 `read-settings path` 줄이 나오고 "not reached statically from index.html"이 통과 | 고친다 |
| 진입 측정 2 | 알림·문구만 넣은 뒤 build + check-bundle(Node 26·22) | 진입 몫(판정 Node 22) | 측정이라 실패가 없다 |
| 린트·형식 | `npm run lint` | 경계 메시지 47 → 50, 기존 경계 그대로 걸림(S11) | 고친다 |
| 타입 | `npm run typecheck` | 계약 더하기(C57 변경) | 고친다 |
| 시험+커버리지 | `npm test` | 새 시험(S·R·O), 바뀐 기존 시험의 기대값(단언 수 유지), 줄 80%, 새 순수 파일 다섯 95%(`npx vitest run --coverage tests/u31-read-robustness`), 공유 경로 95%(소유 단위 한정 실행, 예: u32 `detect.ts`) | 기준을 낮추지 않는다 |
| perf | `npm test` 안의 perf 프로젝트(8파일) | 캐시 시작 2초(CI 4초), 64 MiB parse+검증·stringify 각 1초(CI 2초), 지금 perf 그대로 | 한도를 올리지 않는다. 측정을 안정시키고, 그래도 넘으면 캐시 상한을 32 MiB로 낮춘다(performance-design.md 1절) |
| e2e | `npm run test:e2e` | 187개 + 새 명세(읽는 중 알림·실패 줄·설정의 큰 파일 목록과 두 단추, `page.route` 가짜 응답, axe 0건 라이트·다크) | 고친다 |
| 묶음 | `npm run check:bundle` + Node 22 | 진입 ≤ 709,610B(한도), 증가 ≤ +800B(목표), `read-settings` ≤ 4,096B, `anomalies` ≤ 16,384B, 정적 도달 없음 | 진입: +800B 이하 진행. 넘으면 읽는 중 알림의 내용 부품을 `read-settings`로 옮기고, 그 뒤 +1,200B 이하면 이유를 적고 진행, 넘으면 멈추고 묻는다 |
| CI | GitHub Actions | 세 작업 녹색, verify 시간(45분 안, 38분 넘으면 작업 나누기를 요청자와 정함). 이 단위의 새 시험이 verify를 1분 넘게 늘리지 않음(NFR9.312). 비교는 작업 전체 시간이 아니라 두 구간이다(실행마다 전체가 21~29분으로 흔들림). 기준선은 U46 푸시(실행 43595385753, Node 22)의 Vitest Duration 749.9초와 e2e 187개 12.7분이다. 코드 요약에 이 단위의 시험 파일·e2e 증가분으로 어림한 예상 증가를 먼저 적고, 푸시 뒤 실측을 deferred-backlog CI 시간 행에 더해 누적을 본다 | `CI fixes:` 커밋 |

## 3. 커밋과 되돌리기

- 작업 단위 커밋은 `u31-read-robustness: …`이고, 기록 커밋은 `aidlc: 261112-briefing-style-guide U31 records — …`다.
- 작업 단위 커밋에는 코드·시험·설정과 README의 "읽기 캐시와 지우는 법" 안내(앱 데이터 폴더의 `read-cache/`, 설정의 [읽기 캐시 지우기], 손으로 지우는 법)가 든다.
- 기록 커밋에 함께 넣는 것:
  - 이 단위의 기록 폴더 `construction/u31-read-robustness/`, `aidlc-state.md`, 감사 파일, 단계 일기(`construction/<stage>/memory.md`)
  - 이 단위의 기능 설계 중 바꾼 인셉션 문서 다섯(requirements, stories, story-map, unit-of-work, contract-summary)
  - deferred-backlog의 CI 시간 행에 U46 푸시 시간(실행 43595385753)을 더한다.
  - "나머지 빈 상태 약 27곳" 행을 "처리됨(U46)"으로 표시한다. 목록 밖 약 35곳은 인텐트 끝에 옮긴다.
- 넣지 않는 것: `.DS_Store`, `aidlc/.aidlc-subagent-inflight`, 요청자의 인텐트 설명 문서 `knowledge/documents/intent-briefs/2026-11-12-bedrock-briefing.md`(계정 정보가 있어 요청자에게 묻기 전에는 커밋하지 않음, 지금까지와 같음). 커밋 전에 `git status`로 이 목록과 대조한다.
- 되돌리기는 infrastructure-specification.md 5절이다.

## 4. 비밀 값과 환경

새 비밀 값, 환경 변수, AWS 권한이 없다. GitHub Actions에는 지금처럼 AWS 자격 증명을 두지 않는다. 시험은 바깥 모델·네트워크를 부르지 않는다. 캐시 시험은 임시 앱 데이터 폴더(시험마다 새로 만들고 지움)를 쓴다.
