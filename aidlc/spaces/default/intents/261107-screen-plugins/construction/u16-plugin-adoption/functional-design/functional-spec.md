# 기능 명세 — U16 플러그인 카탈로그·적용 현황

> 입력: 이 단계의 `rules.md`(BR125~BR128), `entities.md`, `functional-design-questions.md`(Q1 A·Q2 A), `inception/user-stories/stories.md`(US4.1~US5.4·US9.1·US13.1), `inception/refined-mockups/mockups.md`(4절·5절), C32·C33·C34, `inception/requirements-analysis/requirements.md`(FR4·FR5·FR9·FR13), `inception/domain-design/components.md`, `inception/units-generation/unit-of-work.md`(U16).
>
> 맡는 스토리: **US4.1~US4.3(화면·판정 몫), US5.1~US5.4, US9.1, US13.1(적용 시연 몫)**. 서버는 스냅샷 파생 판정과 응답 둘(C32 새 경로, C33 확장), 화면은 탭 넷·설정 양식·프로젝트 칸이다.

## 1. 서버 흐름

```
snapshot(U15: pluginFolders, 하니스 composeStamps/pluginSelection/pluginStageNodes)
  ├─▶ AidlcPluginCatalog ──▶ GET /aidlc-plugins (C32: folders+plugins+readIssues)
  └─▶ PluginAdoption(adoption/) ─▶ 셀 판정(BR126) ──▶ GET /plugin-status?kind=aidlc (C33)
                                        │                └ /plugin-status/cell?kind=aidlc
                                        └─▶ Governance.aidlcAdoption (C34, 같은 캐시 슬롯)
```

- 판정(BR126.1~.4): FR5.3 6줄 표 + 버전 축(Q1 A) + 유형(FR5.4) + 근거 키. `records-disagree`는 읽기 문제로 1회/칸.
- 응답(BR127.1): `kind=aidlc`는 같은 모양에 선택 필드, **쿼리 없음은 바이트 동일** — `record-unreadable` 키 충돌의 해법(검토 M2): 쿼리 없는 응답의 `unknownByReason`은 지금 네 키 그대로(`UNKNOWN_REASONS` 불변), `record-unreadable`은 `kind=aidlc` 응답의 자체 이유 목록에서만 낸다. 바이트 동일 회귀는 캡처한 고정 응답과 비교한다. 열거 추가 영향: `PluginState`+`composed-disabled`(index 5), `STATE_CODES`+`c`, `REASON_CODES`+`ru` — 실제 소비처 목록은 4절(검토 M1 교정: U9의 status-meaning.ts는 대상이 아님).
- 409는 기존 재시도 규칙 그대로(C34 포함).

## 2. 화면 흐름 (/plugins 탭 넷 + 설정 + 프로젝트 칸)

- **AI-DLC 플러그인 탭**: Cloudscape Cards 2~3열(시안 4.1절) — 이름·버전·설명·작성자·의존·기여 배지(있는 키만)·더하는 단계/덧붙이는 대상·폴더 경로. 같은 이름은 카드 둘 다(폴더 이름으로 구분). 읽기 문제 상자(50개 상한 + 더 있음 표시). 빈 상태 두 가지(BR125.2).
- **적용 현황 탭**: 프로젝트 줄 × 플러그인 열(열은 카탈로그∪도장 이름, 50줄/쪽). 칸은 하니스당 한 줄 — 기호+글자(●켜짐 ◐합성됨·꺼짐 ○미합성 ?확인 불가) + 버전 표시(⚠버전 다름(저작 x.y.z) / ⓘ저작 버전 모름) + 유형 덧붙임(더한 단계 (페이즈) / ⓘ효과는 기록에서 확인할 수 없음 — 둘 다 유형은 두 줄). 칸 없음은 `—`. 빈 상태(AC5.1.9). 시연 선택자 `u6-status-table`은 이 표에.
- **셀 자세히**: 기존 셀 열람 방식 그대로 + C33 셀 선택 필드(근거 키 툴팁 "어느 파일의 무엇" — interaction-spec).
- **사내 도구 탭**(검토 M3 — 시안 4.2 문장을 따름): 지난 카탈로그 **양식**(추가·고치기·지우기)과 지난 **사내 도구 적용 표**(새 test id `u6-internal-status-table`, `not-offered`="해당 없음"·설치됨·꺼짐·복제본 다름·`u6-status-unknown-summary` 전부 그대로) 두 절이 함께 있다.
- **버전 탭**: 불변.
- **탭 id와 옛 값 매핑**(BR128.1): `aidlc`(기본)·`status`·`internal`·`versions`. 옛 `?tab=catalog`→`internal`, 옛 `?tab=status`→`status`(새 표 — 지난 표의 시험은 internal로 따라감), 장면 7과 `ProjectPlugins` 링크(`tab=status`)는 그대로 적용 현황 탭에 닿는다.
- **설정 화면**: 종류 메뉴에 "플러그인 폴더", 경로 오류 세 문구(시안 5절), 저장 중 로딩, Esc 포커스 복귀(BR128.2).
- **프로젝트 상세 플러그인 칸**(FR9): "적용 n개 · 이름 버전, …" + 버전 다름 덧붙임 + "꺼짐 n개" / "확인 불가"(BR127.2) — U18이 남긴 자리 부품의 글자만 바뀜.

## 3. 오류·빈 상태 (시안 11절 그대로)

| 상황 | 결과 |
|---|---|
| 카탈로그/현황 요청 실패 | 탭 안 오류 알림 + 다시 시도 |
| 폴더 하나 읽기 실패 | 읽기 문제로만, 나머지 표시(BR125.2) |
| 합성 기록 전무(실제 모드) | "합성된 플러그인 없음 —…" 빈 상태, 오류 알림 없음 |
| 그래프만 읽기 실패 | 적용 상태 영향 없음(C33), 단계 목록은 매니페스트 이름으로 |

## 4. 바뀌는 시험·열거 영향 (team.md — 값·위치만, 단언 수 유지)

| 대상 | 지금 쓰임 | 바꾸는 방법 |
|---|---|---|
| `tests/u6-governance/web/*`의 카탈로그 양식 시험 | 탭 둘 전제 | 사내 도구 탭에서 같은 단언(탭 id만) |
| 지난 적용 표 시험(`status.test.tsx` 등) | `u6-status-table`의 사내 도구 값(미적용·설치됨·꺼짐·해당 없음·복제본 다름) | **내용째 이동**: 사내 도구 탭 `u6-internal-status-table`에서 같은 단언(선택자만 — 검토 M3) |
| `tests/e2e/u6-governance/governance.spec.ts`, 장면 7 | `u6-status-table`의 사내 도구 값 단언 | 선택자 `u6-status-table`은 새 AI-DLC 표 — 사내 도구 값 단언은 `u6-internal-status-table`로 내용째 이동, 새 표는 샘플 AI-DLC 값 단언(U16 시험). 파일별 전후 단언 수 기록 |
| `/plugin-status` 응답 모양 시험 | 필드·값 목록 | **쿼리 없음 바이트 동일 회귀 추가**(캡처 고정 응답 비교). 기존 단언 불변 |
| 닫힌 열거 소비처(검토 M1 — 실제 목록) | `PluginState`·이유 집계를 도는 코드 | `src/web/u6-governance/format.ts`(`STATE_ICONS`·`stateText`·`lineText`·`stateByCode`/`reasonByCode` — `Record<PluginState,…>`라 값 추가 필수), `src/server/u6-governance/index.ts`(`emptyReasons()`는 네 키 유지 — M2 해법, `PLUGIN_STATES[...]` 읽기 3곳), `src/server/u8-reports-analytics/calc/org-comparison.ts`(사내 도구 배열만 돎 — 값 추가만, u8 단언 유지), `tests/u8-reports-analytics/server/analytics.test.ts`(`PLUGIN_STATE_INDEX` 값 +1), `tests/u6-governance/web/helpers.ts`(가짜 `unknownByReason`은 네 키 유지). **U9의 `status-meaning.ts`는 대상 아님** |
| `GovernanceSlots.tsx` `ProjectPlugins`·`tests/u6-governance/web/slots.test.tsx` | 쿼리 없는 응답의 '플러그인 켜짐 n/m'·'카탈로그 없음' | `kind=aidlc` 전환 + FR9 문구('적용 n개 · …'·'꺼짐 n개'·'확인 불가'; 저작 버전 모름은 이름·버전만 — m7) — 단언 수 유지 |
| 설정 화면 시험(U15가 이동 완료분) | plugin-folder 라벨·샘플 줄 | 등록 양식·오류 문구는 U16 새 시험 |

위 밖에서 닫힌 열거에 기대는 곳이 더 나오면 같은 방식(값 추가·단언 유지)으로 옮기고 코드 요약 표에 더한다.

## Assumptions & Open Questions

- 첫 검토(NOT-READY, Major 4·Minor 9) 반영: 열거 소비처 실제 목록(M1), 쿼리 없음 네 키 유지 + 캡처 비교(M2), 탭 id 표·지난 적용 표의 internal 배치·내용째 이동(M3), 캐시 슬롯 분리 필드(M4), 확인 불가 이유 대응·pluginSelection 네 상태·records-disagree 정의·정확 일치·Q1 "카탈로그 항목 둘 이상" 문구·400/404·summary·clonesDiffer·자르기 규칙·FR9 모름 문구(m1~m7), AC5.4.2 Deferred(m8). `rules/` 새 판정 파일의 95% 소유 추가는 NFR 단계 항목(m9).
- [assumption] 적용 현황 표의 행 정렬·쪽수는 지금 `/plugin-status`와 같다(50줄/쪽, 같은 순서 — C33).
- [assumption] 샘플 7상태는 U15가 커밋한 샘플 작업공간으로 이미 성립(AC13.1.1) — U16은 샘플을 바꾸지 않고 끝-끝으로 확인만 한다.
