# 기능 명세 — U17 간트 플러그인 단계·페이즈 묶음

> 입력: 이 단계의 `rules.md`(BR129~BR130), `entities.md`, `functional-design-questions.md`(Q1 A·Q2 A), `inception/user-stories/stories.md`(US6.1~US6.2·US8.1·US13.1), `inception/refined-mockups/mockups.md`(7절), C35·C30, `inception/requirements-analysis/requirements.md`(FR6·FR8·FR13), `inception/domain-design/components.md`, `inception/units-generation/unit-of-work.md`(U17).
>
> 맡는 스토리: **US6.1~US6.2, US8.1, US13.1(간트 몫 — AC13.1.3)**. 서버는 귀속 선택 필드 둘(C35), 화면은 페이즈 묶음과 한 줄 행이다.

## 1. 서버 흐름

```
snapshot.workspaces[] (U15: harnesses[].pluginStageNodes)
  └─▶ intentsOf(): intentKey → { record, projectKey, rootPath, + pluginStageNodes(.claude) }
        └─▶ buildTimeline ──▶ runs[].pluginAttribution (슬러그 일치, BR129.1~129.2)
                          └─▶ meta.pluginStages (노드 전부 — 계획된 행 표시용)
                                └─▶ GET /intents/:intentKey/stages (C35: 선택 필드만 추가)
```

- 귀속(BR129.1~129.2): 그 인텐트 워크스페이스의 `.claude` 노드만 본다. 슬러그 정확 일치. 노드 없음·필드 없음·빈 목록이면 귀속 없음.
- 기존 `StageRun.phase`·체크리스트 `phase`는 그대로(BR129.4). 노드 `phase`는 `pluginAttribution.phase`로만 간다.
- 그래프 읽기 실패(BR129.3): 귀속 없이 전부 일반 단계, 응답은 성공, 읽기 문제는 **U15가 이미 센 것 하나**(C30) — U17은 다시 세지 않는다.
- `DECISIONS_REQUIRED_FIELDS` 불변(두 필드 모두 선택 — NFR7). 다른 C5 경로(`/events`·`/outputs`)는 불변.
- 캐시: 귀속은 `buildTimeline` 안에서 계산되어 기존 타임라인 캐시(`IndexSlot.timelines`)에 함께 담긴다 — 새 캐시 슬롯·새 요청 없음.

## 2. 화면 흐름 (인텐트 상세 간트)

- **페이즈 묶음**(BR130.1~130.3): 다섯 페이즈 머리 + 맨 끝 "기타" 머리 하나(Q1 A·Q2 A). 묶음은 **새 행 종류가 아니라 `GanttModel.groups` 목록**이다(검토 R-4 — `GanttRow`에 지어낸 필드가 없고 `axisOf`도 그대로). 페이즈 비교는 대소문자를 무시한다(`Operation`도 오퍼레이션). 머리는 `<라벨> (<단계 수>)`, 접으면 `· 경과 x h`(그 묶음의 stage·head 행 막대만 합산 — 단위 행 제외, 검토 R-2). 처음 모두 펼침, 머리 버튼·Enter·Space로 접기, `[모두 접기]`/`[모두 펼치기]`. 묶음을 접으면 그 묶음의 단계·단위 행이 모두 숨고(그 행들의 막대는 키보드 순서에서도 빠진다), 펼치면 각 단계 머리의 펼침 상태는 그대로 돌아온다. **시간축은 접어도 변하지 않는다**(검토 R-3).
- **한 줄 행**(BR130.4): 행마다 있던 페이즈 색 칩·페이즈 이름을 없앤다(페이즈는 묶음 머리에 한 번). 행은 단계 이름(단위 행은 `↳ <단위>`) 한 줄이다.
- **플러그인 행**: ⬢ + 플러그인 색 테두리 + 배지 `<플러그인> 플러그인이 추가한 단계`, 꺼진 플러그인은 배지에 `(지금 꺼짐)`.
- **계획된 플러그인 행**(BR130.6, 검토 R-1): 지금 간트는 실행 없는 단계를 아예 빼지만, **귀속이 있는 체크리스트 단계만** 막대 없는 행(`bars: []`, 상태 `planned`)으로 되살린다 — 시안 7절이 간트 안에 그리는 `⬢ prd-doc-review … 계획됨` 행이다. 막대가 없으므로 키보드 순서와 시간축은 그대로이고, 단계 수에는 들어가되 경과에는 0을 더한다. 그 밖의 계획된 단계는 지금처럼 간트에 없고 표로 보기에만 있다(FR8.2 유지).
- **그대로인 것**: 막대, 대기 빗금, 표로 보기, 포커스 툴팁, 키보드 순서, 시연 선택자 `u4-timeline`(FR8.2·시안 7절).
- **VisualKit**: 플러그인 색 토큰 하나(페이즈·모델 색과 겹치지 않음, 라이트·다크 3:1) + 배지 부품.

## 3. 오류·빈 상태 (시안 11절 그대로)

| 상황 | 결과 |
|---|---|
| 간트 요청 실패 | 탭 안 오류 알림 + 다시 시도(불변) |
| 실행된 단계 없음 | 지금의 "아직 실행된 단계가 없습니다" 그대로 |
| 그래프 읽기 실패 | 모든 행 배지 없이, 읽기 문제는 U15가 센 하나(BR129.3) |
| 페이즈 모름 | 맨 끝 "기타" 묶음(Q1 A) |

## 4. 바뀌는 시험 (team.md — 값·위치만, 단언 수 유지)

| 대상 | 지금 쓰임 | 바꾸는 방법 |
|---|---|---|
| `tests/u11-intent-detail/web/gantt.test.tsx`(단언 34) | 행마다 `u4-gantt-phase` 칩·라벨, 두 줄 행 | 같은 수의 단언으로 **페이즈 머리의 라벨**과 한 줄 행을 확인(선택자·값만 — BR130.5) |
| `tests/u11-intent-detail/server/gantt-rows.test.ts`(단언 22) | `buildGanttRows` 행 목록·순서 | 묶음 행이 끼어든 목록으로 기대값만 이동(순서·수 확인은 유지) |
| `tests/u11-intent-detail/server/gantt-perf.test.ts`(단언 4) | 행 생성 시간 | 한도 불변, 묶음 포함 모델로 같은 측정 |
| `tests/e2e/u11-intent-detail/detail-tabs.spec.ts`(단언 39) | 간트 행·칩 읽기(간트 행을 읽는 **유일한** e2e) | 묶음 머리·한 줄 행으로 값 이동, `u4-timeline` 유지. 전후 단언 수 기록 |
| `tests/e2e/u4-decisions-time/decisions.spec.ts`(44), `tests/e2e/u7-demo/demo.spec.ts`(37) | `u4-timeline` 선택자만 — 간트 행·칩을 읽지 않음 | **불변 확인**(값 이동 대상 아님 — 검토 R-5) |
| `GanttModel` 소비처 | `rows`·`start`·`end` | `groups` 추가(선택 아닌 새 필드이지만 행 종류는 그대로 — 검토 R-4). 기존 행 단언은 유지 |
| `DECISIONS_REQUIRED_FIELDS` 시험 | 필수 필드 목록 | **불변**(선택 필드 추가라 단언 그대로 — NFR7) |
| `src/web/u4-decisions-time/timeline/gantt-rows.ts` 95% 소유 | `[u11-intent-detail]` | U17 시험이 파일 전체를 덮으면 소유자에 `u17-gantt-plugin-stages`를 **더한다**(NFR 단계 항목) |

샘플 데이터는 바꾸지 않는다: studio `261103-prd-pilot`이 돈 플러그인 단계(`prd-doc-generate`, AC13.1.3·AC6.2.1)와 계획된 단계(`prd-doc-review`, AC6.2.2)를 이미 갖고 있고, 상태 파일이 둘을 `OPERATION PHASE`로 묶어 둔다. 꺼진 플러그인의 옛 실행(AC6.2.3)·그래프에 없는 슬러그(AC6.2.4)·페이즈 모름(Q1 A)·그래프 읽기 실패(AC6.2.5)는 샘플에 없으므로 **단위 시험 fixture**로 확인한다.

## Assumptions & Open Questions

- [assumption] 묶음 머리는 `GanttModel.groups`가 말하는 구역 머리로 그린다(행 목록에 끼워 넣지 않는다). 표로 보기는 지금 그대로다 — 머리도, 계획된 플러그인 행의 추가도 표에는 영향이 없다.
- [assumption] 접힘 상태는 화면 안 상태로만 두고 URL·저장소에 남기지 않는다(지금 단계 머리 토글과 같다).
