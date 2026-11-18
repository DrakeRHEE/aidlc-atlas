# 전달 파이프라인 — U36 u36-briefing-controls

> 입력:
> - 이 단위 NFR 설계
>   - `performance-design.md` PD-3: 진입 판정선은 기준 + 400B
>   - `performance-design.md` PD-4: `briefing`·`briefing-settings`·`briefing-consent` 경로
>   - `performance-design.md` PD-5: `SERVER_ONLY_TEXTS` 표지
>   - `security-design.md` SD-7: 순수 파일 목록
>   - `reliability-design.md` RD-6: PATH_TARGETS 84 → 89
> - `logical-components.md` LC-23~LC-31
> - 지금 설정
>   - `.github/workflows/ci.yml`: verify·e2e, Node 22·24, 45분, `npm ci`, `npm audit`
>   - `vitest.config.ts`: perf 10파일, PATH_TARGETS 84
>   - `playwright.config.ts`: 서버 둘
> - CI 상태: U34(43884964850)·U35(44011548305)·U43(44052117354) 푸시는 GitHub 계정 결제 문제로 작업이 시작하지 못했다. U35는 요청자 C, U43은 요청자 A로 CI 없이 푸시했다.
>
> **CI 설정 파일은 바꾸지 않는다.**

## 1. 파이프라인 모양

1. **기준선.** 고치기 전, 바뀌지 않은 트리에서 `npm test`, `npm run test:e2e`, `npm run build` + check-bundle(Node 26·22·24)을 돌린다.
2. **로컬 확인.** `npm run verify`를 돌린다.
3. **Node 22·24 재측정.** `npx -y node@22 scripts/check-bundle.mjs`와 `npx -y node@24 ...`로 진입·청크를 다시 잰다.
4. **커밋 전 CI 확인.** 최신 `main` 실행(지금 44052117354, U43)의 상태를 본다(`gh run view <id> --json jobs`).
   - **"시작하지 못함"의 기준:** 작업 다섯이 모두 `conclusion: failure`이고 각 작업의 `steps`가 0개다.
   - **돌고 있으면:** `gh run watch <id> --exit-status --interval 60`을 백그라운드로 기다린다. 한도는 60분이다. 빨간색이면 `CI fixes:`를 먼저 한다.
   - **여전히 시작하지 못하면:** 요청자에게 다시 묻는다. 고를 길은 셋이다. 커밋·푸시, 커밋만, 기다림. 앞 단위의 선택은 그 단위에만 적용된다.
   - **남은 위험:** 결제가 고쳐진 뒤 처음 도는 실행이 U34·U35·U43·U36을 한꺼번에 시험한다. 실패하면 어느 단위의 것인지 가려 `CI fixes:`로 고친다.
5. **푸시.** 작업 단위 커밋과 기록 커밋을 한 번에 푸시한다.
6. **푸시 뒤.** 그 커밋의 실행을 4단계와 같은 기준으로 확인한다. 시작하지 못했으면 deferred-backlog의 CI 줄에 실행 번호를 더한다. 시연 태그(`v0.5.0`)는 CI가 녹색인 커밋에만 붙인다.

## 2. 단계와 판정 기준

| 단계 | 명령 | 확인하는 것 | 실패하면 |
|---|---|---|---|
| 기준선 | 1단계 | 시험 3,382개·97.29%·e2e 237개(U43 뒤). 진입 Node 22·24 705,738B → 판정선 **706,138B**. `briefing` 9,811B, `briefing-settings` 3,135B 경로를 잰다 | 녹색이 아니면 손대지 않고 알린다 |
| 린트 | `npm run lint` | 순수 파일 넷이 `BRIEFING_PURE_FILES`에 든다. 경계 메시지는 56 그대로여야 하고(같은 메시지), 실제 수를 코드 요약에 적는다. U7 메시지 글자를 고쳤으면 그 글자를 단언하는 시험의 기대값만 고친다 | 고친다 |
| 시험+커버리지 | `npm test` | 줄 80% 이상, PATH_TARGETS 89곳 각 95%(개수 시험 89). U33~U35·U43 시험 녹색. 기대값만 옮기는 시험이 있고 단언 수는 그대로다. 카드 순서·판정 배지·단추 자리, U35 startup·settings-rules, U28·U35 check-bundle 목록, U13 고정 빌드가 대상이다. 새 의존 없음(NFR7.361)은 `package.json` 차이 0줄로 본다 | 시험을 약하게 하지 않는다 |
| perf | `npx vitest run --project perf tests/u33-briefing-thread` | U33 perf 파일의 새 항목 셋. (a) 미리보기 cold ≤ 1,000ms·warm ≤ 300ms (b) 막힘 POST warm ≤ 300ms (c) 샘플 POST cold ≤ 1,000ms·warm ≤ 300ms. 모두 CI ×2. 기존 항목 녹색, perf 10파일 그대로 | 한도를 올리지 않는다 |
| e2e | `npm run test:e2e` | 새 명세 하나(RD-5). 흉내 서버: 설정 세 상태 axe, 동의 모달(needs-renewal로 띄움)·미리보기 모달(초점·Esc·axe 두 테마), 만들기 → 결과(상한 200), 횟수 경고(상한 = 지금 used). 첫 서버: 샘플 만들기, 샘플 없음 문구. 고친 기존 명세도 녹색이어야 한다. U33·U35는 공용 도우미로 켜고 끈다. U32 `anomalies.spec.ts`의 켜는 링크 단언은 흉내 서버로 옮긴다. 그 밖에 훑어서 찾은 명세도 같다(infrastructure-specification.md 4절) | 고친다 |
| 묶음 | `check:bundle` + Node 22·24 재측정 | 아래 다섯을 본다. 숫자는 코드 요약에 적는다 | 아래 '실패하면' |

**묶음에서 보는 것과 실패하면:**

| | 보는 것 | 실패하면 |
|---|---|---|
| (a) | 진입 ≤ **706,138B**. 도구 한도는 709,610B라 +400B를 판정하지 못한다. 그래서 사람이 대조한다 | 먼저 요청자에게 묻는다 |
| (b) | `briefing` 경로 ≤ 16,384B이고, 남는 몫 ≥ 2,048B | 남는 몫이 모자라면 `briefing-preview`로 뗀다(PD-4) |
| (c) | `briefing-settings` 경로 ≤ 4,096B | 넘으면 요청자에게 묻는다(PD-4, 추천 (a)) |
| (d) | `briefing-consent` 경로 ≤ 4,096B. 설정은 세 곳을 바꾼다(검토 Minor 1). `vite.config.ts`에 `name: 'briefing-consent'` 그룹을 두고(대상 `settings/ConsentModal.tsx`·`settings/consent-messages.ts`), `briefing-settings` 그룹에서 그 둘을 뺀다. `check-bundle.mjs`에 `BRIEFING_CONSENT_CHUNK = 'briefing-consent'`·`BRIEFING_CONSENT_LIMIT_BYTES = 4_096`과 `CHART_CHUNKS` 줄을 둔다(`.d.mts` 선언 포함). U13 고정 빌드 시험에도 그 청크를 넣는다 | 넘으면 내용을 줄인다. 한도는 그대로다 |
| (e) | 진입 금지 문자열 0건, 서버 전용 문자열 0건(샘플 표지 포함) | 고친다 |

## 3. CI 시간 어림

- 새 시험은 server 약 12파일, web 약 6파일이고, 대부분 순수·서비스·화면 시험이다.
- perf 항목 셋은 기존 세계를 다시 써서 몇 초다.
- e2e 명세 하나에 장면이 다섯쯤이라 약 40~60초다.
- 어림은 verify +45초, e2e +60초다.
- U36 뒤 e2e 작업은 Node 22에서 약 20분 안팎으로 어림한다. 작업 제한 45분 안이다.

## 4. 바깥 호출과 데이터

시험은 데모 데이터와 시험 파일 안의 지어낸 값만 쓴다. 바깥 모델·AWS·네트워크를 부르지 않는다. CI에는 AWS 자격 증명이 없다(그대로).
