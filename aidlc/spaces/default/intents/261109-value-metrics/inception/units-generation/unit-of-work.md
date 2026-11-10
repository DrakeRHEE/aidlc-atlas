# 작업 단위 정의 — 가치 파생 지표와 화면 다듬기

> 입력: `inception/domain-design/components.md`(새 구성 요소 3 + 기존 변경 10)·`decisions.md`(ADR-001~006), `inception/requirements-analysis/requirements.md`, `inception/user-stories/stories.md`, 이 단계의 `units-generation-questions.md`(Q1 A: 8단위, Q2 A: U29 생략 가능) — 분해 계획 승인됨(Approve Plan).
>
> 전부 이 저장소 한 앱 안의 조각이라 배포 모델은 모두 **embedded**(단일 Node 프로세스 + 정적 화면)다. 번호는 직전 인텐트 U21 다음인 U22부터. 새 소스 폴더는 u10(`src/server/u10-*`, `src/web/u10-*`) — 폴더 번호와 작업 단위 번호는 다른 체계다(도메인 설계 R-07).

## 단위 표

| Unit ID | Directory | Kind | 복잡도 | 배포 | 요약 |
|---|---|---|---|---|---|
| U22 | u22-value-kit | library | M | embedded | visual-kit 공용 부품: DeltaChip·빈 상태 규격·형식 함수 2종 |
| U23 | u23-value-server | service | L | embedded | ValueMetricsEngine + BaselineStore: 파생 지표 API·기준선 저장 |
| U24 | u24-value-dashboard | ui | L | embedded | 가치 화면 부품 + 설정 기준선 칸 + 대시보드 2단 재배치 |
| U25 | u25-report-chips | ui | M | embedded | 보고 6카드·히어로 델타 칩 교체 + 히어로 지렛대 문구(겹침 버그 수정) |
| U26 | u26-trace-before | service | M | embedded | 추적 "도입 전" 판정 확장 + 목록 줄 표시 |
| U27 | u27-feed-graph | ui | M | embedded | 의사결정 피드 연속 접기 + 그래프 라벨 겹침 처리 |
| U28 | u28-visual-polish | ui | M | embedded | 색 변수 승격·도넛 팔레트 분리·빈 상태 3곳 적용 |
| U29 | u29-test-metrics | service | S | embedded | (Could — 생략 가능) test-results.md 파싱 + 규모 표시 |

**kind 선정 기준(검토 R-04)**: 단위의 **주 산출물**(새로 만드는 핵심 코드)이 있는 쪽을 따른다 — U23(집계·저장 서버)·U26(판정 순수 함수)·U29(파서·스냅샷 적재)는 서버 로직이 주라 `service`, 화면 몫은 기존 줄·자리에 붙는 소폭 표시다. U22는 실행 경로 없는 재사용 부품이라 `library`, 나머지는 화면이 주라 `ui`. 혼합 단위를 쪼개지 않는 이유: 판정과 그 표시(U26), 파싱과 그 표시(U29)는 같은 요구(FR6, FR11)의 검증 단위라 쪼개면 어느 쪽도 혼자 수용 기준을 닫지 못한다.

## 단위 정의

### U22 u22-value-kit — visual-kit 공용 부품 (library, M)

- **경계**: `src/web/app-shell/visual/` 안의 추가만 — DeltaChip(증가·감소·없음·신규·단서 Popover, goodDirection 색), 빈 상태 규격 부품(제목+설명+행동, ✓ 톤 변형), 형식 함수 2종(금액 센트 생략, 시간 일 병기 — 기존 함수 불변), 델타용 색 변수(`--atlas-g-delta-*`).
- **소유·전달**: visual-kit 경계(데이터 무지, messages·shell-context만) 유지. 화면 적용은 소비 단위(U24·U25·U28) 몫.
- **제약**: 번들 initial 그룹에 들어감 — 크기 주의(NFR10). axe 등급 무관 0건 라이트·다크(목업 점검표).
- **구현 메모**: 목업 0.1~0.3절과 interaction-spec의 DeltaChip 명세 그대로. 델타 칩의 "좋은 방향" 메타데이터 위치는 FD가 정하고 이 단위는 prop 모양만 고정.

### U23 u23-value-server — 가치 서버 (service, L)

- **경계**: 새 서버 폴더 `src/server/u10-value-insights/`(ValueMetricsEngine + BaselineStore) + app-settings 구역 소유자 표에 baseline·baseline-demo 추가 + U8 문에 기존 핵심 지표 계산 노출 + `src/shared/contracts/`에 새 응답 모양 추가(기존 `*_REQUIRED_FIELDS` 불변 — NFR7) + 샘플 기준선 기본값(FR12, 지어낸 값).
- **책임**: 지렛대·결과물 규모(조직/인텐트 범위), 절감 추정(+근거 항목·통화 불일치 코드), 리드 문장 조각(+성립 플래그), 보증 4값. 캐시 키 `snapshotId | 기준선 updatedAt | 모드`(ADR-001). 기준선 검증(양수·통화 목록)과 저장 API.
- **제약**: ESLint 단위 목록에 u10 행 추가(앞 번호만 규칙). 과장 방지(FR3.2a)·분모 0(NFR6) 분기는 서버가 코드로 내려줌. 수식은 FD 확정.

### U24 u24-value-dashboard — 가치 화면과 대시보드 2단 (ui, L)

- **경계**: 새 화면 폴더 `src/web/u10-value-insights/`(LeadSentence·GovernanceAssuranceCard·SavingsCard·BaselineSettingsSection·LeverageLine + 요청 훅 + messages ko·en) + web-u3 대시보드 2단 재배치·최대 폭 1440·"표로 보기" 규모 행·자리 제공 + web-u2 설정 화면 기준선 칸 직접 배치 + web-u4 요약 탭 자리(C26)에 지렛대 줄 등록.
- **제약**: U18 재구성 금지(재배치만 — FR7.4), 자리 등록 방식(web-u3·u4는 새 단위를 가져오지 않음 — ADR-002), 자리 계약은 Contract Design이 명시(검토 R-08). 히어로 카드는 이 단위가 아니라 U25(web-u8 소유). 새 색 참조는 `--atlas-g-*` 공용 변수만(검토 R-03).
- **구현 메모**: 목업 1·2·5절과 상태표(12절) 그대로. 1600×1000 빈 띠 기준(FR7.3)·1280px 2열 유지(목업 11절).

### U25 u25-report-chips — 보고·히어로 델타 칩 (ui, M)

- **경계**: web-u8 — 보고 "직전 기간 대비" 6카드와 대시보드 히어로 4카드(HeroSlot)의 델타를 U22 DeltaChip 규격으로 교체, 히어로 "사람 차례" 카드 보조 문구를 지렛대 축약형으로(보조 영역 정확히 2줄·144px 상한 — 목업 1절), 값은 U23 API.
- **합격 기준 소유**: 비용 카드 겹침 버그 수정(FR5.4 — 1600×1000 겹침 0), 카드 높이 900·1280·1600 동일 — **이 두 기준은 u22만으로 시험 가능하고, u23 간선은 히어로 지렛대·델타 값 전용이다(검토 R-05)**.
- **제약**: 히어로 칩 기간 라벨은 FD 확정 전 자리표시(목업 0.1절). 새 색 참조는 `--atlas-g-*` 공용 변수만(검토 R-03 — U28 합격 기준 보호).

### U26 u26-trace-before — 추적 "도입 전" (service, M)

- **경계**: server-u9 `trace-state.ts` 판정 확장(FD가 정한 규칙·R-11 정의 구현) + web-u9 목록 줄 표시(배지 앞세움·끊김 보조 글자 — 목업 4절).
- **불변식**: 추적 기록이 하나라도 있으면 "도입 전" 아님(FR6.4) — 기존 분류의 표시는 전후 동일(AC6.3.3), 기존 traceState 네 경로 일관성 유지.
- **제약**: FD의 정의·규칙 확정이 선행 입력 — 기능 설계 전에 코드 착수 불가(단위-주요 걷기에서 자연 충족).

### U27 u27-feed-graph — 의사결정 가독성 (ui, M)

- **경계**: web-u4 — 피드 연속 접기(순수 묶음 계산 + FeedGroupRow, A·R·D 비접힘, 필터 전 판정·묶음 단위 필터 — 목업 7절), 그래프 라벨 겹침 처리(순수 배치 계산 + 포커스 그룹 툴팁, 화살표 이동 — 목업 6절).
- **제약**: 기존 확인 내용(배지·사람·필터·`?event=`) 유지(FR8.3), `?event=` 딥링크는 묶음 펼침. 레인 아바타·범례는 범위 제외(FR8.4). 새 색 참조는 `--atlas-g-*` 공용 변수만(검토 R-03).

### U28 u28-visual-polish — 색 체계·빈 상태 적용 (ui, M)

- **경계**: 화면별 로컬 색 참조를 `--atlas-g-*` 공용 변수로 승격·치환(FR9.1 — 보이는 색 불변 기본), 비용 화면 에이전트 도넛 팔레트 분리(FR9.2 — 단색 농도 스케일 권장), 빈 상태 3곳 적용(사람 2곳·조직 탐색 — U22 부품 사용, ✓ 톤).
- **합격 기준 소유**: 같은 의미 색 변수가 전 화면 하나(시험으로 확인), 두 도넛 첫 세 조각 순서 다름, 라이트·다크 axe 유지.
- **제약**: U22의 빈 상태 부품이 선행. visual-kit `colors.ts`를 U22와 둘 다 만지므로 통합 지점에 명시.

### U29 u29-test-metrics — 시험 수·커버리지 파싱 (service, S) — **Could, 생략 가능**

- **경계**: record-reader에 test-results.md 보수적 파서 + 스냅샷 선택 필드 적재(ADR-004 — 요청 때 파일 안 읽음), U23 집계가 규모에 덧붙임, 표시는 **U24가 만든 자리**(인텐트 상세 규모 줄 끝·"자세한 숫자" 규모 행 끝 — 목업 12절)에 조각을 더하는 것이라 u24에 의존한다(검토 R-02).
- **생략 분기(Q2 A)**: 어느 단위도 U29에 의존하지 않으므로 빼도 DAG가 깨지지 않는다 — 일정 부족 또는 구현 곤란(AC11.1.3 — 설계·코드 계획이 근거와 함께 제안, 요청자가 게이트에서 확정) 시 이 단위만 빼고 `deferred-backlog.md`에 "구조화 파일이 생기면"으로 남긴다. 어디에 놓을지는 Delivery Planning 몫. 파싱 실패는 값 없음으로만(NFR6).
- **제약**: 스냅샷 확장은 선택 필드 + 기존 소비자 불변 시험(도메인 설계 R-09).

## Assumptions & Open Questions

- [assumption] 모든 단위는 team.md 방식(단위 완료마다 `npm run verify` → main 커밋 → 푸시)을 따른다. 커밋당 한 단위.
- [assumption] 수식·판정 규칙 등 FD 확정 항목(지렛대·절감 수식, 도입 전 규칙·R-11, 델타 메타데이터 위치, 자리 계약)은 각 단위의 Functional Design에서 확정한다 — U23·U24·U25·U26의 선행 입력.
