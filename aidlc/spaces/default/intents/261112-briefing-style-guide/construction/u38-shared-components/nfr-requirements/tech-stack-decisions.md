# 기술 선택과 그 밖의 비기능 요구 — U38 u38-shared-components

> 입력: `construction/u38-shared-components/functional-design/{functional-spec,rules,frontend-components}.md`, `inception/requirements-analysis/requirements.md`(NFR4·NFR5·NFR6·NFR7·NFR9·NFR11·NFR12), `inception/contract-design/contract-summary.md`(C61), 코드 지식 베이스 `aidlc/spaces/default/codekb/aidlc-atlas/technology-stack.md`, `vitest.config.ts`(PATH_TARGETS — `delta-format.ts` 소유 u22-value-kit, `MetricCard.tsx` 소유 u18-metric-cards-dashboard), Cloudscape 3.0.1407 설치본.

## 1. 기술 선택

| 항목 | 선택 | 근거 |
|---|---|---|
| 페이지 머리 | Cloudscape `Header variant="h1"`(description·actions·counter)를 감싼 `PageHeader` | 새 라이브러리 없음, SG-13 |
| 본문 폭 | `AppLayout maxContentWidth`(이미 `ShellLayout`에 있음) 기본값 1440 | 대시보드가 이미 쓰는 방식 |
| 첫 열 고정 | Cloudscape `Table stickyColumns` | 공개 속성 |
| 숫자 칸 정렬 | 블록 래퍼 `atlas-num-cell`(text-align end, tabular-nums) | Cloudscape 열 정의에 가로 정렬이 없음 |
| 엷은 판 색 | 미리 계산한 hex 변수(두 모드 블록) | `:root` 한 곳의 `color-mix`는 다크에서 틀림, 기존 색 시험 구조 |
| 스파크라인 점 | 두 번째 SVG(viewBox 없음, `circle cx %`) | 늘려도 둥근 점, 속 빈 점 유지 |
| 정확한 값 표시 | 기존 `Popover`(칩 메모와 같은 아이콘) | 새 부품 없음. Cloudscape `Tooltip`은 쓰지 않는다(델타 칩 청크 4KB 한도) |
| TableViewToggle | `Button variant="inline-link"` + `nativeButtonAttributes`(`aria-controls`) | 공개 속성에 `aria-controls`가 없음 |
| 새 실행 의존 | 없음 | NFR7 |

## 2. 그 밖의 비기능 요구

| ID | 요구 | 판정 기준 |
|---|---|---|
| NFR4.381 | 새 문구는 모두 ko·en 쌍이다. 토글 둘, 알림 둘, 크게 둘, 정확한 값 줄 하나, "값 없음" 하나, 표 머리 "목록" 하나, 화면 설명 8쌍이다. 출처 배지는 괄호만 뺀다. 각 단위 접두사 규칙을 지킨다(공용 부품은 `u10.visual.`, 화면 설명은 그 화면 단위의 접두사). | 메시지 쌍 시험, `collectRegistrations` 접두사 검사 |
| NFR5.381 | API·서버·숫자의 의미는 바뀌지 않는다. C61은 더하기만 한다(`Badge.weight`, `TableViewToggle` 속성). `HeroMetricCard`·`DeltaChip` 속성은 그대로다(`meaning` 그대로 받음, 그리는 곳만 바뀜). | 타입 검사, 기존 시험 |
| NFR5.382 | 화면 모양이 바뀌어 기존 시험의 기대값이 바뀌면, 이유를 코드 요약에 남기고 기대값만 고친다. 단언 수는 줄이지 않는다. 대상은 `functional-spec.md` 8절 표이고, 코드 생성 첫 단계에서 파일마다 `expect(` 수를 센다. | 코드 요약의 전/후 표 |
| NFR6.381 | 실패 경로가 새로 생기지 않는다. `GaugeCell`은 분모 0이면 "—"이고, `StatusBadge weight="filled"`는 채움 글자 색이 없는 의미를 받으면 엷음으로 그린다. 모르는 의미는 지금처럼 중립 + "알 수 없음"이다. | 단위 시험 |
| NFR9.381 | 줄 커버리지 80% 이상, 경로 목표 95% 그대로다. 새 순수 파일 둘을 경로 목표에 더하고, 소유는 `u38-shared-components`다. 하나는 `GaugeCell`의 값 계산(`gauge-text.ts`), 다른 하나는 표 도우미의 순수 부분(`table-cells.ts`)이다. PATH_TARGETS는 지금 55곳(U32 뒤)에서 57곳이 된다. | PATH_TARGETS 55 → 57, verify |
| NFR9.382 | `delta-format.ts`(소유 u22-value-kit)와 `MetricCard.tsx`(소유 u18-metric-cards-dashboard)는 이 단위가 고친다. **소유 목록은 바꾸지 않는다**(검토 Major — 팀 관행의 소유 단위는 자기 시험만으로 그 경로 전체를 덮는 단위다). 새 분기(크게 규칙, 기간 표시 자리, 히어로 고정 틀)의 기대값은 소유 단위의 시험 파일에 더한다. 기존 단언은 기대값만 바꾸고 수를 줄이지 않는다. 이 단위의 시험은 새 부품과 화면 쪽을 본다. | 소유 단위 한정 실행(`npx vitest run --coverage tests/u22-value-kit`, `tests/u18-metric-cards-dashboard`)에서 두 파일이 각각 95% 이상, 전체 실행에서도 95% 이상. 실측을 코드 요약에 적는다 |
| NFR9.383 | 시험의 양과 종류는 Standard 전략이다(부품마다 5~8개, 경계는 통합 시험). e2e는 머리·폭·카드 높이·스파크라인·표 세 가지를 샘플 모드로 본다. 대비 시험은 server 프로젝트다. | 시험 수 기록 |
| NFR11.381 | 경계: 새 부품은 `src/web/app-shell/`(PageHeader)와 `src/web/app-shell/visual/`(나머지)에 둔다. 화면 단위는 지금처럼 visual-kit과 app-shell만 가져온다. 새 ESLint 경계는 없다. 기존 visual-kit 경계(라우터·등록·데이터 요청을 가져오지 않음)를 새 부품도 지킨다. | 린트 |
| NFR12.381 | 검증 기록은 Build and Test 몫이다. 이 단위는 측정(진입 전/후, 카드 높이 실측, 대비 최솟값)과 기대값 이동표를 코드 요약에 남긴다. 사람 화면 출처 배지 모양 확인(AC6.3.3)의 캡처 표는 Build and Test가 찍는다. | 코드 요약 |

## 3. 걸리지 않는 요구

- NFR1(서버 시간): 서버를 바꾸지 않는다. 화면 시간 한도만 NFR1.381로 지킨다.
- NFR10(비용 통제): 바깥 호출이 없다.
