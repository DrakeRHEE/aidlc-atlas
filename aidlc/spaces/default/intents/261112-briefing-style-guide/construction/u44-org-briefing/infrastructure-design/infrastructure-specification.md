# 인프라 명세 — U44 u44-org-briefing

> 입력: 이 단위 NFR 설계 `nfr-design/{performance,security,scalability,reliability,observability}-design.md`·`logical-components.md`(LC-1~LC-28), 기능 설계 `functional-design/functional-spec.md`(조직 줄·API), `inception/domain-design/components.md`(BriefingService·FactPackBuilder·BriefingScreens), 계약 C50~C55·C59, 팀 관행 Deployment(로컬 실행만, 127.0.0.1)

**AWS 자원·서버 설정·CI 설정은 바꾸지 않는다.** 바깥 호출은 U35의 Bedrock 클라이언트 그대로이고, 조직 범위는 같은 받는 곳·같은 동의·같은 장부를 쓴다.

## 1. 실행 환경

- 새 환경 변수는 없다. 새 설정 섹션도 없다(`briefing`·`briefing-controls`·`briefing-usage` 그대로).
- 앱 데이터 폴더의 브리핑 캐시 폴더에 조직 항목 파일(`<keyId>.json`)이 생긴다. 항목 판은 2 그대로다.
- 되돌리기: `v0.4.0`에는 브리핑이 없다. U36·U43·U42 판은 조직 항목 파일만 형식 오류로 지운다(NFR 설계 SD-5). 다시 올리면 사람이 [만들기]를 누를 때만 다시 만든다.
- 서버 메모리: 조직 묶음 메모 한 칸(묶음 150개, 약 40~60KB, 가명표)이 는다. 특이점 메모 칸 수(2)는 그대로다.

## 2. 저장소에 들어가는 것

- 서버·웹 코드, 시험, `demo/briefing-samples.json`(조직 샘플 두 편, 데모 데이터만)
- `eslint.config.js`(서버 `BRIEFING_PURE_FILES`에 이름 둘), `vitest.config.ts`(include 두 줄, PATH_TARGETS 89 → 92)
- README는 바꾸지 않는다. 대시보드의 한 줄은 화면에서 드러나고, 켜기·동의·상한 사용법은 U36 README 그대로다.

## 3. 시험 실행 환경 (e2e)

| 서버 | 포트 | 이 단위에서 보는 것 |
|---|---|---|
| 첫 서버(샘플 모드) | 4781 | **읽기만 한다**(검토 R-03). 대시보드 순서(리드 y < 조직 줄 y < 특이점 개수 y), [브리핑 보기] 펼침·접힘, 팀 링크 → 팀 상황 머리 초점, axe 라이트·다크(접힘·펼침). [만들기]는 누르지 않는다 |
| 둘째 서버(흉내) | 4782 | 꺼짐 → '팀별 브리핑 보기'만, 켜짐(`enableFakeBriefing`) → [만들기] → 미리보기 모달(범위 '조직 전체') → [보내기] → 결과 줄. 결과 줄 상태 axe 두 테마 |

- `playwright.config.ts`는 바꾸지 않는다.
- 둘째 서버의 상태는 공용 도우미로 나눈다. U44 명세의 `beforeEach`·`afterEach`는 `resetFakeBriefing`이다(U42가 프로필·리전·모델까지 되돌리게 고친 판).
- 시작 상태는 'none 또는 needs-renewal'로 본다. 켜기는 `enableFakeBriefing`으로 한다(동의 포함).
- 둘째 서버에서 조직 POST는 기간 장부에 한 건을 더한다. `enableFakeBriefing`의 상한 200과 U36 명세의 "상한 = 지금 used" 장면은 서로 다른 시험 안에서 각각 상한을 다시 둔다. 그래서 U44의 한 건이 U36 장면에 새지 않는다. 코드 생성 전에 그 명세가 상한을 장면 안에서 다시 두는지 훑어 확인한다.
- 첫 서버에서 테마를 바꾸는 장면은 `page.route`로 설정 응답만 가로챈다(U39·U42 방식). 서버 설정을 바꾸면 `afterEach`에서 demo·ko·light로 되돌린다.
- **명세 사이 새는 상태(검토 R-03).** e2e는 알파벳 순서로 돌고(`workers: 1`) `u44`는 `u39`·`u43`보다 뒤다. 첫 서버에서 [만들기]를 누르면 조직 샘플 결과가 그 서버에 남아, 뒤에 도는 명세(`u46-empty-states`, `u5-cost`, `u6-governance`, `u7-demo`, `u8-reports-analytics`, `u9-traceability`)가 여는 대시보드의 조직 줄이 바뀐다. 그래서 첫 서버 장면은 읽기만 하고, [만들기] → 샘플 흐름은 서버·웹 단위 시험이 확인한다. 둘째 서버를 쓰는 명세(U32·U33·U35·U36·U42)는 모두 U44보다 앞이라, 둘째 서버의 결과 캐시와 장부 한 건은 뒤 명세에 닿지 않는다. 그래도 Step 1에서 위 여섯 명세가 대시보드 리드 영역의 높이·글자를 단언하는지 훑는다. 단언하면 조직 줄의 '만들기' 상태(첫 서버 기본)를 기대값에 넣는다.
- 조직 줄은 대시보드 리드 영역에 한 줄을 더한다. U39·U24 e2e 순서 단언은 조직 줄 id를 담지 않아 그대로다. 순서는 U44 명세가 새로 단언한다.

## 4. 바깥 호출

없다. 시험은 데모 데이터, 가짜 포트, 흉내 서버만 쓴다. CI에 AWS 자격 증명이 없다(그대로). 실제 Bedrock 1회 확인은 Build and Test의 팀 관행 네 단계이며, 요청자가 고르는 묶음에 조직 범위가 선택지로 들어간다.
