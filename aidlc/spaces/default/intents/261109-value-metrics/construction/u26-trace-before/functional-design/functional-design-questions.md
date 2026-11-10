# 기능 설계 질문 — u26-trace-before

> 입력: `inception/units-generation/unit-of-work.md`(U26)·`unit-of-work-story-map.md`(US6.1~6.3), `inception/user-stories/stories.md`(AC6.x, US6 Assumptions의 R-11), `inception/requirements-analysis/requirements.md`(FR6.1~6.4, NFR6·NFR7), `inception/domain-design/components.md`(server-u9-traceability·web-u9), `inception/contract-design/contract-summary.md`(C46), `inception/refined-mockups/mockups.md` 4절, 기존 코드(`src/server/u9-traceability/trace-state.ts`·`chain/index.ts`·`index.ts`·`routes.ts`, `src/shared/contracts/trace.ts`, `src/web/u9-traceability/TraceListPage.tsx`).
>
> 이 단위가 FD에서 확정해야 하는 열린 항목은 상류가 "FD 확정"으로 넘긴 3건이다. R-11(스토리 검토)이 **확정의 주인을 FD 리드(아키텍트)로, 순서를 ① 정의 → ② 규칙 → ③ AC 갱신으로 못 박았으므로** 요청자에게 새로 묻지 않고 근거와 함께 확정해 rules.md에 적는다.

## Questions

없음. 확정 근거:

1. **"추적 기록"의 정의(R-11)**: U20의 not-yet 판정(`trace-state.ts`)이 이미 "코드 생성 추적 파일(`construction/<unit>/code-generation/traceability.json`)의 유무"를 판정 신호로 쓴다. FR6.4가 "U20의 not-yet 판정과 같은 원칙"을 요구하므로 같은 신호로 정의한다 — **추적 기록 = 단위의 코드 생성 추적 파일**. 설계 단계(요구·스토리·설계)의 traceability.json은 워크플로 자체의 기록이고, 이 화면이 재는 "추적"(요구 → 코드 연결)은 코드 생성 기록에서 시작하므로, 넓은 정의(모든 기록)를 쓰면 실측 사례(`starter-kit-polish`)가 영원히 "도입 전"이 될 수 없어 AC6.2.1(교정 대상)과 정면 충돌한다 — R-11이 그 경우를 "요구 수준 충돌 보고"로 지정했지만, 좁은 정의로 충돌 자체가 생기지 않는다.
2. **판정 규칙(가치 자료 열린 질문 4)**: 신호는 "기록 부재"(하니스 종류 아님). 기존 판정 입력 3값(완료 여부·기록 유무·코드 생성 기록 유무)이 네 경로 전부에서 이미 계산되므로 새 데이터 배관이 없다. 하니스 종류 신호는 스냅샷에 없는 값이라 새 수집이 필요하고, 같은 하니스라도 추적을 쓴 인텐트와 안 쓴 인텐트가 섞여 판별력이 낮아 기각. 규칙: **완료했고, 기록은 있으나 코드 생성 추적 파일이 하나도 없으면 "도입 전"** — 기존 세 값(none·not-yet·traced)의 판정은 그대로다(rules.md BR241).
3. **열거 값 이름(C46)**: `before-tracing` — 목업이 확정한 영어 배지 문구 "Before tracing"과 같은 단어라 값과 표시가 서로를 설명한다.

## Assumptions & Open Questions

- [assumption] 실측 사례(`starter-kit-polish` 0/8·끊김 160, `intent-coach-chatbot` 0/7·끊김 46)는 **코드 생성 추적 파일이 없는 완료 인텐트**다 — 기록이 하나도 없었다면 현재도 "추적 없음"(none)으로 보였을 것이므로 설계·검증 단계 기록 또는 매트릭스 행은 있되 코드 생성 기록이 없는 모양이 유일하게 실측과 맞는다. 만약 실제 데이터에 코드 생성 추적 파일이 있다면 그 사례는 정의상 "도입 전"이 아니며(FR6.4 불변식 우선), R-11의 지정대로 FR6.1의 표시 완화로만 다루고 요구 수준 충돌을 요청자에게 보고한다.
- [assumption] 인텐트 상세의 추적 탭·요약 줄 표시는 이 단위에서 바꾸지 않는다(U26 경계 = 판정 확장 + **목록 줄** 표시). 새 값은 네 경로 전부로 내려가되(C46), 목록 줄 외 소비자는 기존 표시(게이지·끊김)를 유지한다 — FR6.1의 합격 기준이 목록 줄만 가리킨다.
