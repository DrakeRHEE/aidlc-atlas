# 인프라 명세 — U45 u45-briefing-export-diff

> 입력: 이 단위 NFR 설계 `nfr-design/{performance,security,scalability,reliability,observability}-design.md`·`logical-components.md`(LC-1~LC-18, 검토 반영판), 기능 설계 `functional-design/functional-spec.md`(보고 절·Markdown 절·차이), `inception/domain-design/components.md`(web-u8 내보내기, BriefingService, BriefingScreens), 계약 C50·C59, 팀 관행 Deployment(로컬 실행만, 127.0.0.1)

**AWS 자원·서버 설정·요청 경로·CI 설정은 바꾸지 않는다.** 이 단위는 바깥 모델을 새로 부르지 않는다. 차이는 서버 메모리의 캐시 항목으로 계산하고, 보고 절은 지금 GET `/api/v1/briefings?scope=org&lang=`을 쓴다. 새 경로·질의 이름·처리기가 없으므로 네트워크에 닿는 면은 그대로다.

## 1. 실행 환경

- 새 환경 변수·설정 섹션·파일 종류가 없다. 캐시 항목 판(2)과 파일 이름(`<keyId>.json`)도 그대로다.
- 서버 메모리: 응답마다 직전 하나를 되돌린 값이 잠깐 생길 뿐 들고 있는 것이 늘지 않는다. 가명표 LRU(400)는 직전 표를 갱신하지 않으므로 오히려 오래된 표가 먼저 밀려난다(SD-4).
- 응답 크기: done 응답이 사라진 안건 문장만큼(위 약 6KB) 는다.
- 되돌리기: 이전 판은 `diff` 필드를 모른다. 캐시는 그대로 읽히고, 보고 화면에는 자리가 없어 절 없이 내보낸다(RD-4). 남는 파일이 없다.

## 2. 저장소에 들어가는 것

- 서버·웹 코드(LC-1~LC-15), 시험
- `vite.config.ts`(그룹 `briefing-report`, `isAnomaliesModule` 제외), `scripts/check-bundle.mjs`(상수·`forbid` 단언), `eslint.config.js`(`BRIEFING_PURE_FILES`에 `diff`), `vitest.config.ts`(include 두 줄, PATH_TARGETS 92 → 94)
- 데모 데이터는 바뀌지 않는다. 새 샘플 브리핑도 없다(샘플 모드는 캐시를 쓰지 않아 차이가 없음).
- README는 바꾸지 않는다. 보고 절은 보고 화면에서 드러나고, 브리핑 켜기·동의 사용법은 U36 README 그대로다.

## 3. 시험 실행 환경 (e2e)

새 명세 `tests/e2e/u45-briefing-export-diff/export-diff.spec.ts` 하나다. `playwright.config.ts`는 바꾸지 않는다.

| 서버 | 포트 | 이 단위에서 보는 것 |
|---|---|---|
| 첫 서버(샘플 모드) | 4781 | **읽기만 한다.** 보고 화면 요약 탭의 절이 none-yet 줄, 절이 보고 영역 맨 아래, Markdown 내려받기에 '## 조직 브리핑'과 none-yet 줄, PDF·PNG 5s. 최악 크기 장면과 차이 카드 장면은 `page.route`로 조직 GET 답만 가로챈다 |
| 둘째 서버(흉내) | 4782 | `enableFakeBriefing` → 조직 브리핑 준비 → 보고 화면의 절 shown → Markdown 내용(제목, 줄 이름, 근거 id `f-<n>`, 버린 문장 줄) → axe 두 테마. `resetFakeBriefing` 뒤 보고 화면 → off 줄, PDF 5s |

- **둘째 서버의 조직 브리핑 준비(검토 R-05).** 명세 안의 도우미 하나가 (1) 조직 GET으로 상태와 `packHash`를 읽고, (2) done이면 그대로 쓰고, (3) ready이면 그 `packHash`로 조직 POST를 보내고, (4) 202면 GET을 1초 간격으로 다시 읽어 done까지 기다린다(10초 상한). U44 마지막 장면이 남긴 조직 항목이 있으면 (2), 이 명세만 따로 돌리면 (3)~(4)로 간다. 어느 길이든 그 뒤의 단언은 같다(절 shown, Markdown 내용). 요청 머리는 지금 도우미처럼 `origin: BRIEFING_ORIGIN`이다.

- **차이 카드와 최악 크기는 `page.route`로 만든다(NFR 설계 PD-4·observability-design 변경).** 흉내 서버에서 같은 데모 데이터로 두 번 만들면 묶음 해시가 같아 직전이 건너뛰어지고(BR453.1), [다시 만들기]도 모두 버림일 때만 된다. 데이터를 바꿀 길을 서버에 새로 만들면 시험 전용 경로가 생긴다. 그래서 브라우저 쪽에서 GET 답에 `diff`를 넣은 done 답(데모 글자, 지어낸 값)과 최악 크기 답(문장 14개, 200자, 근거 6개)을 돌려준다. U39·U42가 설정 답을 가로챈 방식과 같다. 직전 찾기·비교 자체는 서버 서비스 시험이 맡는다.
- **지어낸 답의 출처와 모양(검토 R-03).** 첫 서버의 조직 GET은 브리핑 없는 상태라 `route.fetch()` 답에 `diff`만 얹을 수 없다. 그래서 명세 옆 도우미 파일 `tests/e2e/u45-briefing-export-diff/answers.ts`가 done 답 전체를 만든다. 두 함수 `doneWithDiff()`(안건 3, 새 안건 1, 사라진 안건 1)와 `worstSize()`(문장 14개, 200자, 근거 6개)이고, 글자는 데모 낱말과 지어낸 숫자뿐이다. 반환 형은 `src/shared/contracts/index.ts`의 `BriefingState`(C50)로 선언한다. 그래서 모양이 계약과 어긋나면 `npm run typecheck`가 실패한다. 근거 `source`는 서버 `fact-drafts.ts`의 `FACT_SOURCES`에 있는 값(예: `u11.anomaly.severity`)을 글자로 쓴다. e2e 파일은 서버 모듈을 가져오지 않는다.
- **차이 카드 장면.** 대시보드의 조직 줄 [브리핑 보기]로 카드를 펼친 뒤, 차이 줄·'새로' 배지·사라진 안건 펼침을 보고, axe를 라이트·다크 두 테마로 돌린다(펼침 닫힘·열림, 검토 R-03).
- **명세 사이 새는 상태.** e2e는 알파벳 순서로 돌고(`workers: 1`) `u45`는 `u44` 뒤, `u46`·`u5-cost`·`u6`·`u7`·`u8`·`u9` 앞이다. 첫 서버에서는 [만들기]를 누르지 않으므로 뒤 명세의 대시보드·보고 화면이 바뀌지 않는다. `page.route`는 그 페이지에만 걸린다. 둘째 서버를 쓰는 명세는 U32·U33·U35·U36·U42·U44로 모두 U45보다 앞이라, U45가 남기는 조직 항목과 장부 한 건은 뒤 명세에 닿지 않는다.
- **보고 화면을 여는 기존 명세(검토 R-02).** U8·U13·U21·U25·U38·U41·U46 일곱이다. 셋을 따로 적는다. (1) U38은 `/reports`에서 axe와 h1 개수(1)를 본다. 절 머리는 h2(`Header variant="h2"`)이고 h1을 더하지 않으므로 그대로다. (2) U46은 빈 기간 보고를 연다. 빈 기간에는 `SummaryTab`이 보고 영역을 그리지 않으므로 절도 없다. 그때 Markdown에는 절을 붙이지 않는다(`briefing: undefined`, 성능 설계 PD-3 변경 줄). (3) U13·U21·U25는 보고 영역 바깥의 차트·칩을 본다.
- **보고 영역을 보는 기존 명세.** U8 `reports.spec.ts`는 Markdown을 `toContain`으로만 보고 PDF·PNG는 시간과 머리 바이트만 본다. 절(첫 서버의 none-yet 줄)이 붙어도 그대로다. U41 `reports-cost.spec.ts`는 보고 영역 안 `.atlas-metric`이 다섯 개이고 모두 24px임을 본다(182~186). 그래서 보고 절은 `atlas-metric` 클래스를 쓰지 않는다. U41의 컨테이너 사이 간격 단언은 보고 영역 바깥 상자를 재므로 절이 안에 들어가도 그대로다.
- 콘솔 오류 감시는 `test.use({ channel: 'chromium' })`, 문제 감시는 `watchProblems`다. 테마 장면은 `page.route`로 설정 답을 가로채고, 서버 설정을 바꾸면 `afterEach`에서 demo·ko·light로 되돌린다.

## 4. 바깥 호출

없다. 시험은 데모 데이터, 흉내 포트, `page.route`의 지어낸 답만 쓴다. CI에 AWS 자격 증명이 없다(그대로). 실제 Bedrock 1회 확인은 Build and Test의 팀 관행 네 단계이며 이 단위가 따로 부르지 않는다.
