# 단위 사이 최종 추적 — 화면·플러그인 인텐트

> 입력: `aidlc engine sensor-traceability --stage build-and-test` 출력(이 단계에서 실행), U15~U21 단계별 `traceability.json`, `inception/requirements-analysis/requirements.md`(FR1~FR14, NFR1~NFR11), `inception/user-stories/stories.md`(인수 기준).

## 판정

**통과(pass true). uncovered 0.**

처음 실행에서는 **NFR3(접근성)과 NFR8(ko·en 문구)** 둘이 이어지지 않았다. 각 단위의 NFR 요구·설계 추적에는 파생 ID(NFR3.161·NFR3.171~173·NFR3.211~214, NFR8.161·NFR8.171·NFR8.211)가 있었지만, **코드 생성 추적에 그 파생 ID의 실제 파일 대상이 빠져** 인텐트 수준 연결이 끊겨 있었다. 이 단계에서 구현·시험이 실재하는 파일로 채웠다(약속이 아니라 이미 있는 것을 가리키게 함):

| 단위 | 더한 ID → 대상 |
|---|---|
| U16 | NFR3.161 → `tests/e2e/u16-plugin-adoption/adoption.spec.ts`(axe 라이트·다크 × 탭 4), NFR8.161 → `src/web/u6-governance/messages.ts` |
| U17 | NFR3.171 → `tests/e2e/u17-gantt-plugin-stages/gantt.spec.ts`, NFR3.172 → `tests/u17-gantt-plugin-stages/web/gantt-plugin-stages.test.tsx`(머리 ARIA·키보드), NFR3.173 → `src/web/app-shell/visual/colors.ts`(plugin.stage 의미·3:1), NFR8.171 → `src/web/u4-decisions-time/messages.ts` |
| U21 | NFR3.211·213·214 → `tests/e2e/u21-polish-spread/spread-polish.spec.ts`(axe·900px 측정), NFR3.212 → `src/web/u2-ingestion/TopBar.tsx`(secondaryText), NFR8.211 → `src/web/u8-reports-analytics/messages.ts` |

세 단위의 코드 생성 추적 센서도 다시 통과(invalid_targets 0).

## ID 범위

- **FR1~FR14, US/AC 전부, NFR1~NFR11**이 U15(기록 읽기·샘플) → U16(판정·화면) → U17(간트 귀속·묶음) → U18(카드 규격·대시보드) → U19(마스터-디테일·패널) → U20(추적 사슬·not-yet) → U21(확산·좁은 화면·콘솔)으로 이어진다.
- 미룬 것: AC5.4.2(U16 FD에서 NFR로 위임해 NFR 추적이 덮음), US5.9류의 다음 인텐트 항목 없음(이 인텐트 요구 아님).
- 각 단계 추적은 그 단계 검토·센서에서 이미 개별 통과했고, 이 단계는 **인텐트 수준 합산**을 확인했다.

## Assumptions & Open Questions

- 없음.
