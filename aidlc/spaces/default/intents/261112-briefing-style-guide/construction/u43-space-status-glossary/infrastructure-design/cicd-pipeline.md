# 전달 파이프라인 — U43 u43-space-status-glossary

> 입력:
> - 이 단위 NFR 설계
>   - `performance-design.md` PD-2: 진입 판정선은 기준 + 400B
>   - `performance-design.md` PD-3: `glossary` 청크, `anomalies`·`briefing` 경로
>   - `security-design.md` SD-4: 경계 둘
>   - `logical-components.md` LC-15: PATH_TARGETS 81 → 84
> - `inception/domain-design/components.md`, `functional-design/functional-spec.md`, 계약 C49
> - 지금 설정
>   - `.github/workflows/ci.yml`: verify·e2e, Node 22·24, 45분, `npm ci`, `npm audit`
>   - `vitest.config.ts`: perf 10파일, PATH_TARGETS 81
> - CI 상태: U34(43884964850)와 U35(44011548305) 푸시는 GitHub 계정 결제 문제로 작업이 시작하지 못했다. 요청자가 U35를 CI 없이 푸시하기로 골랐다(C).
>
> **CI 설정 파일은 바꾸지 않는다.**

## 1. 파이프라인 모양

1. 로컬에서 `npm run verify`를 돌린다.
2. 진입·청크를 Node 22·24로 다시 잰다(`npx -y node@22 scripts/check-bundle.mjs`, `npx -y node@24 ...`).
3. **커밋 전 CI 확인.** 먼저 최신 `main` 실행(지금 44011548305, U35)의 상태를 본다(`gh run view <id> --json jobs`).
   - **"시작하지 못함"의 기준:** 작업 다섯이 모두 `conclusion: failure`이고 각 작업의 `steps`가 0개다. 이것이 결제 문제의 모양이다.
   - **실행이 시작돼 돌고 있으면:** `gh run watch <id> --exit-status --interval 60`을 백그라운드로 기다린다. 한도는 작업 제한 45분 + 여유 15분 = 60분이다. 녹색이면 다음으로 간다. 빨간색이면 `CI fixes:`를 먼저 한다. 60분이 넘어도 끝나지 않으면 요청자에게 알린다.
   - **여전히 시작하지 못하면:** 요청자에게 다시 묻는다. 고를 길은 셋이다. 커밋·푸시, 커밋만 하고 푸시는 미룸, 기다림. U35의 선택(C)은 그 단위에만 적용된 것이다.
   - **남은 위험(검토 Major 1):** U34는 CI가 시작하지 못했고 U35는 CI 없이 푸시했다. 그래서 결제가 고쳐진 뒤 처음 도는 실행이 U34·U35·U43을 한꺼번에 시험한다. 실패하면 어느 단위의 것인지 가려 `CI fixes:`로 고친다.
4. 작업 단위 커밋과 기록 커밋을 한 번에 푸시한다.
5. **푸시 뒤:** 그 커밋의 실행을 3단계와 같은 기준으로 확인한다. 시작하지 못했으면 deferred-backlog의 CI 줄에 실행 번호를 더한다. 시연 태그(`v0.5.0`)는 CI가 녹색인 커밋에만 붙인다(팀 관행). 그래서 결제가 고쳐지기 전에는 태그를 붙이지 않는다.

## 2. 단계와 판정 기준

| 단계 | 명령 | 확인하는 것 | 실패하면 |
|---|---|---|---|
| 기준선 | 고치기 전, 바뀌지 않은 트리에서 `npm test`, `npm run test:e2e`, `npm run build` + check-bundle(Node 26·22·24) | **시험:** 3,313개, 97.27%, e2e 232개인지 본다(U35 뒤). **진입:** Node 22·24가 705,019B인지 본다. 그러면 판정선은 **705,419B**(기준 + 400B)다. **청크:** `anomalies`(3,420B)·`briefing`(9,073B) 경로를 잰다 | 녹색이 아니면 손대지 않고 알린다 |
| 린트 | `npm run lint` | 경계 둘(용어집 순수 블록, 웹 가져오기와 예외 블록)과 `space-status.ts`의 detect 블록을 본다. **통과 조건:** 린트 녹색이다. 경계 메시지 수는 실제 수를 코드 요약에 적는다(54 → 56 어림) | 고친다 |
| 시험+커버리지 | `npm test` | 줄 80% 이상, PATH_TARGETS 84곳 각 95%(개수 시험 84), U32·U33·U34 시험 녹색. 기대값만 옮기는 시험이 있고 단언 수는 그대로다. 판 3 기대값, 그리고 **메시지 수 단언**이다. 메시지 수는 `tests/u32-anomalies/server/lint-boundaries.test.ts` 126행 `toBe(54)`와 같은 꼴의 U31 `boundaries.test.ts`가 단언한다(검토 Major 2). 새 의존이 없다는 것(NFR7.431)은 `package.json` 차이 0줄로 본다 | 시험을 약하게 하지 않는다 |
| perf | `npx vitest run --project perf tests/u32-anomalies` | U32 perf 파일의 새 항목 둘이다. (1) `/anomalies/spaces` cold ≤ 1,000ms·warm ≤ 300ms(CI ×2) (2) 응답 바이트 ≤ 200KB. U32 기존 항목 녹색, 10파일 그대로다 | 한도를 올리지 않는다 |
| e2e | `npm run test:e2e` | 새 명세 하나에 셋을 본다. (1) 대시보드 팀 상황(카드 순서, 링크 → 팀 상세, 빈 문구, axe 두 테마) (2) 풀이 펼침(키보드 열기·닫기·다시 열기, axe 두 테마) (3) 히어로·KPI 높이와 대시보드 간격(U38·U39 시험 그대로 녹색). 콘솔 감시가 필요하면 `channel: 'chromium'` | 고친다 |
| 묶음 | `check:bundle` + Node 22·24 재측정 | (a) 진입 ≤ **705,419B**다(변경: 요청자 A로 **705,769B**, NFR8.431). 도구 한도 `ENTRY_GZIP_LIMIT`은 709,610B라 +400B를 판정하지 못하므로, 이 숫자는 사람이 대조해 코드 요약에 적는다. (b) `anomalies`·`briefing` 경로 ≤ 16,384B다. (c) `briefing` 경로 여유 ≥ 4,096B다. (d) `glossary` ≤ 4,096B다. (e) 진입 표지 `atlas-glossary-v1` 0건이다 | (a)를 넘으면 먼저 요청자에게 묻는다(PD-2). (c)가 모자라면 `team-status` 청크로 뗀다. (b)(d)를 넘으면 내용을 줄이고 한도는 그대로다(검토 Minor) |
| 화면 많은 스페이스 | `npm test`(화면 시험) | 카드 200장 그리기가 한 번에 끝난다(NFR1.435, 시간 단언 없음) | 고친다 |

## 3. CI 시간 어림

새 시험은 약 12~15파일이고 대부분 순수·서비스·화면 시험이다. perf 항목 둘은 2,000 인텐트 세계의 계산이 공유돼 몇 초다. e2e 명세 하나는 약 20~30초다. verify +40초, e2e +30초로 어림한다.

## 4. 바깥 호출과 데이터

시험은 데모 데이터와 시험 파일 안의 지어낸 값만 쓴다. 바깥 모델·AWS·네트워크를 부르지 않는다. CI에는 AWS 자격 증명이 없다(그대로).
