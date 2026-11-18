## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-17
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u36-briefing-controls/infrastructure-design/cicd-pipeline.md > 2절 e2e 행 (대조: tests/e2e/u32-anomalies/anomalies.spec.ts:61, :95, :137) | e2e 행은 고쳐야 할 기존 명세로 U33·U35 흉내 서버 명세만 든다. 그런데 첫 서버(4781, 샘플 모드)에서 도는 U32 `anomalies.spec.ts`는 `anomaly-enable-link`가 보이고 href가 `/settings#briefing`이며 영문 문구가 'Turn on briefings in settings'라고 세 곳에서 단언한다. 시험 대상은 `orders/default`와 `checkout-redesign`이다. 둘 다 U36 고정 샘플 범위(BR368.1)다. 샘플 모드가 켜지면 BR369.6과 BR368.3은 샘플 범위에서 켜는 링크를 없앤다(`functional-spec.md:100`, `rules.md:393`). `playwright.config.ts:12-15` 주석도 '첫 서버가 브리핑을 꺼 두어 U32 명세가 목록을 본다'는 전제를 적어 둔다. 이 전제가 U36에서 깨진다. 같은 첫 서버를 쓰는 U43·U39~U41 명세도 같은 카드 자리를 지나므로 영향 점검 대상이다. 지금 계획대로면 푸시 뒤 CI e2e가 U32에서 빨개질 수 있다. | e2e 행과 `rules.md` 시험 목록(RD-6)에 '첫 서버(샘플 모드)에서 링크·카드 자리를 단언하는 기존 명세'를 더한다. U32 `anomalies.spec.ts`의 세 단언을 '링크 없음 + 샘플 문구(BR368.3)'로 옮기되 단언 수는 줄이지 않는다. 링크 단언은 링크가 있는 상태(실제 모드, 꺼짐)를 흉내 서버에서 보는 쪽으로 옮긴다. U43·U39~U41·U46 명세가 카드 자리를 단언하는지 `rg briefing\|anomaly-enable tests/e2e`로 훑은 결과를 기록하고, 코드 요약의 전/후 표에 이유를 적는다. | New |
| R-02 | Major | aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u36-briefing-controls/infrastructure-design/infrastructure-specification.md > 4절 시험 실행 환경 | 둘째 서버(4782)는 U33·U35·U36 명세가 한 실행 안에서 이어 쓴다. 서버와 앱 데이터는 파일마다 바뀌지 않고 실행마다 한 번 비워진다(`playwright.config.ts:51`). 4절의 격리 계획에는 구멍이 셋 있다. (1) 첫 상태를 PUT `{enabled:false, periodLimit:20}`로 맞춘다고 했다. 그러나 동의 기록과 장부(`briefing-usage.json`)는 이 PUT으로 지워지지 않고, 동의를 거두는 API도 없다(기능 설계·C53에 철회 없음). U33·U35가 앞에서 켜고 동의하면 U36 명세의 '동의 없음 → 모달' 장면은 재현되지 않는다. 같은 받는 곳으로 다시 켜면 모달 없이 켜지기 때문이다(BR361.3). 계획은 needs-renewal만 모델을 바꾸어 만든다고 한다. 동의가 처음 없는 상태(none)는 다루지 않는다. (2) 장부가 앞 명세의 보내기를 센 채 남는다. U36의 '만들기 → 보내기 → 결과' 장면과 '상한 1' 장면은 앞 명세가 센 횟수에 기대는데, 그 수가 계획 어디에도 적혀 있지 않다. 한 실행 안에서 20회 기본 상한에 닿으면 장면이 예고 없이 막힘으로 바뀐다. (3) 명세 끝에 상태를 돌려놓는 단계(`afterEach`)가 없다. U36 명세는 상한 1·켜짐·동의 상태로 끝난다. 지금은 알파벳순으로 뒤에 둘째 서버를 쓰는 명세가 없어 문제가 없다. 그러나 이 규칙이 코드에도 문서에도 없다. | 4절에 격리 규약을 적는다. (a) 둘째 서버 명세가 공유하는 도우미 `enableFakeBriefing(request)`(프로필 이름·리전·모델 PUT, 동의 PUT, 켜기)와 `resetFakeBriefing(request)`를 `tests/e2e/helpers/`에 둔다. U33·U35·U36이 모두 이것을 쓴다. 지금은 U33 `reset`과 U35 `reset`이 각각 설정만 맞춘다. (b) 'none' 장면은 둘째 서버에서 처음 상태에 기대지 않는다. 명세 순서에 기대지 않으려면 U36 명세를 둘째 서버 앞쪽 명세로 두거나, 시험 전용 환경에서 동의와 장부를 비우는 길(예: 모델 id를 새 값으로 바꾸어 needs-renewal을 쓰고 'none'은 서버 시험으로만 본다)을 계획에 적는다. (c) '보내기 → 결과' 장면은 시작 때 `periodLimit`을 200(최대)으로 올려 앞 명세의 횟수와 무관하게 한다. '상한 1' 장면은 그 뒤에 한다. (d) U36 명세의 `afterEach`에서 `{enabled:false, periodLimit:20}`으로 되돌린다. 알파벳순 뒤쪽 명세가 둘째 서버를 쓰지 않는다는 점은 한 줄로 못 박는다. | New |
| R-03 | Minor | aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u36-briefing-controls/infrastructure-design/cicd-pipeline.md > 2절 묶음 행 | 새 지연 청크 `briefing-consent`(와 필요하면 `briefing-preview`)를 만들려면 `vite.config.ts`의 청크 묶음과 `scripts/check-bundle.mjs`의 상수·목록(지금 `BRIEFING_SETTINGS_CHUNK` 등, `check-bundle.mjs`)을 고쳐야 한다. U35에서 `vite.config.ts` 청크 묶음 추가가 따로 편차로 남았다. 파이프라인은 '경로를 잰다'만 적고, 이 두 파일을 바꾸고, 새 청크가 진입에서 정적으로 닿지 않는다는 검사를 넣는다는 줄이 없다. 지금 계획대로면 (c)·(d) 판정을 어디서 하는지 모호하다. | 묶음 행에 '`vite.config.ts` 청크 묶음, `check-bundle.mjs` 청크 상수·한도(4,096B)·정적 진입 금지 검사를 더한다'를 적는다. 한도는 도구가 판정하고 진입 +400B만 사람이 대조한다고 구분해 적는다. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u36-briefing-controls/infrastructure-design/infrastructure-specification.md > 2절 README | README 갱신 범위가 '브리핑 절'만이다. 지금 README에는 낡은 문구가 세 곳 있다. 데이터 폴더 목록(50행)에는 새 파일 `briefing-controls.json`·`briefing-usage.json`이 없고, '지금 판에서 상황 브리핑은 늘 꺼져 있다'(254행)와 '켜는 스위치와 보내기 전 동의는 다음 판에서 더한다'(261행)가 U36 뒤 사실과 다르다. `ATLAS_E2E_FAKE_BRIEFING` 설명(257행)도 뜻이 넓어진다는 4절 3절 문구와 맞춰야 한다. | 2절 README 행에 위 네 곳을 적는다. 되돌리기 절에는 '옛 버전은 새 파일 둘을 무시한다. 직전 태그로 돌아가면 켜짐·동의·장부가 효력을 잃는다'는 한 줄을 더한다. | New |
| R-05 | Minor | aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u36-briefing-controls/infrastructure-design/infrastructure-specification.md > 5절 바깥 호출 | Build and Test의 실제 Bedrock 1회 확인은 NFR12.361 '네 단계' 참조로만 끝난다. 이 단위가 처음으로 실제 모드를 켜게 하므로 확인 전 준비가 빠졌다. (1) 어느 앱 데이터 폴더로 하는지(요청자의 실제 폴더면 동의·장부 1회·`briefing.json`이 남는다), (2) 확인 뒤 그 흔적을 어떻게 두거나 되돌리는지, (3) 전용 최소 권한 프로필이 README 정책대로 있는지 확인하는 선행 줄, (4) NFR12.361의 (1)번 캡처 표(라이트·다크, 1280px·좁은 폭, 샘플 모드, git 무시 폴더)도 5절·`cicd-pipeline.md`에 줄이 없다. 관리자 기본 프로필을 쓰지 않는다는 규칙은 team.md에 있다. | 5절에 '실제 확인 준비' 네 줄을 더한다. 전용 프로필 확인, 쓸 데이터 폴더와 남는 흔적, 호출 직전 승인 순서(team.md 네 단계), 캡처 표(저장 폴더 `test-results/`, 파일 이름·해시만 기록). 기록에 모델 ID·리전·토큰 수·추정 비용·결과 코드·버린 문장 수만 남는다는 점도 그대로 옮긴다. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| `.github/workflows/ci.yml` 대조 | 작업 다섯(verify×2, e2e×2, dependencies)·Node 22·24·45분·`npm audit`. AWS 자격 증명 단계 없음 | 4단계의 '작업 다섯, steps 0개' 기준과 '자격 증명 없음, CI 파일 안 바꿈' 주장이 맞다 |
| `scripts/check-bundle.mjs` | `ENTRY_GZIP_LIMIT = 678,890 + 30,720 = 709,610` | 기준 705,738B에서 도구 한도까지 여유 3,872B. 판정선 706,138B는 사람이 대조해야 한다는 서술이 맞다. 팀 규칙(여유 1,000B)에도 걸리지 않는다. `briefing` 16,384B 한도와 `briefing-settings` 4,096B 한도도 U33·U35 상수와 맞다. 새 청크 상수·검사는 아직 없다(Minor 1) |
| `playwright.config.ts` | 서버 둘(4781, 4782), 데이터 폴더는 실행마다 `rm -rf`, `workers: 1`, 4782만 `ATLAS_E2E_FAKE_BRIEFING=1` | '실행마다 비움'과 '직렬'은 맞다. 명세 사이의 상태 이월은 막지 못한다(Major 2) |
| `src/server/app-settings/sections.ts` · `data-dir.ts` | 모르는 섹션 파일은 읽지 않고 `*.json.tmp-*`만 청소한다. 깨진 파일은 `<name>.broken-<시각>.json`으로 옮긴다 | '새 파일 둘은 옛 코드가 무시한다'는 되돌리기 주장이 맞다. `briefing.json` 모양 불변식(RD-2)과 함께 양방향 안전하다 |
| `vitest.config.ts` perf | U33·U34 perf 폴더가 perf 프로젝트에 있다 | 'U33 perf 파일에 항목 셋, 새 perf 파일 없음'이 맞고 perf 10파일 그대로다 |
| `.gitignore` | `.aidlc-scratch/`·`.DS_Store`·`test-results/` 있음 | '`.gitignore`는 바꾸지 않는다'와 캡처를 git 무시 폴더에 둔다는 서술이 맞다 |
| AWS 자원·자격 증명 | 신규 환경 변수·CI 변수·IAM 자원 없음. 시험은 `installNoNetwork()`와 가짜 포트 | 이 단위가 AWS 자원을 만들거나 CI에 자격 증명을 두지 않는다는 주장은 맞다 |

### Summary

CI와 묶음 계획은 기준 숫자(3,382개·97.29%·237 e2e·진입 705,738B)와 판정선이 설정과 맞고, 되돌리기와 AWS·자격 증명 주장도 코드와 일치한다. 남은 문제는 e2e다. 첫 서버에서 켜는 링크를 단언하는 U32 명세가 계획의 수정 목록에 없고, 둘째 서버에서 U33·U35·U36 명세가 공유하는 동의·장부 상태의 격리 규약이 비어 있다. 둘 다 Major 한도(2) 안이라 READY로 두되, 코드 계획 승인 전에 이 둘은 반드시 반영해야 한다.
