# 논리 구성 — u23-value-server

> 입력: `construction/u23-value-server/nfr-requirements/*`, `construction/u23-value-server/functional-design/{functional-spec,rules,entities}.md`, `inception/contract-design/contract-summary.md`(C40·C41·C44·C47), `inception/domain-design/components.md`(ValueMetricsEngine·BaselineStore)·`decisions.md`(ADR-001·003), codekb `component-inventory.md`(기존 서버 단위 구조).
>
> 새 서버 폴더 하나(`src/server/u10-value-insights/`)에 들어가고, 파일 구획의 원칙은 **순수 계산을 라우트·저장과 분리**(PATH_TARGETS 100% 등재 대상 — NFR9.231)다.

| 구획 | 성격 | 책임 | 비고 |
|---|---|---|---|
| `leverage.ts` (신설) | 순수 | 지렛대 배수·available 판정, 델타(직전 8주 비교·상태 판정) — BR211.1·216.2·216.3 | PATH_TARGETS 100%, 소유 `u23-value-server` |
| `scale.ts` (신설) | 순수 | 규모 묶음 조립(완료·FR·NFR Met·시험 수 선택 필드) — BR212.1~212.3 | 같음 |
| `savings.ts` (신설) | 순수 | 절감 4상태 분기·센트 변환·basis 항목 — BR213.1~213.3·213.7~213.9 | 같음 |
| `lead.ts` (신설) | 순수 | 리드 조각 5종의 성립 판정·단서 코드 — BR214.1~214.5 | 같음 |
| `assurance.ts` (신설) | 순수 | 보증 4항목 집계(실명 승인·지적 처리의 필드 조건, pct 백분율) — BR215.1~215.6 | 같음 |
| `baseline-store.ts` (신설) | 저장 | 기준선 조회·검증·저장(기존 app-settings 구역 호출), updatedAt 올림 | 검증은 순수 함수로 떼어 같은 파일 안에 — 저장 호출만 부수효과 |
| `index.ts` (신설) | 조립 | 캐시 슬롯(조직 1 + 인텐트 LRU 20), 앞 번호 문 호출, 일관성 재시도, 순수 계산 호출 | 단위의 문(door) — 라우트가 쓰는 유일한 표면 |
| `routes.ts` (신설) | 경계 | `GET /value/insights`·`GET·PUT /value/baseline` 등록, 닫힌 스키마 검증, 오류 매핑(404·409·400) | 기존 라우트 플러그인 패턴 |
| `src/shared/contracts/value-insights.ts` (신설) | 계약 | C40·C41 응답·요청 모양과 자기 `*_REQUIRED_FIELDS` | 기존 계약 파일 불변 |
| `src/shared/contracts/charts.ts` (변경) | 계약 | `PeriodDelta.goodDirection?` 선택 필드 추가(C47) — 작업은 U25지만 모양은 여기서 참조 | 기존 필수 필드 목록 불변 |
| `src/server/u8-reports-analytics/` (변경) | 기존 문 | 핵심 지표 계산 접점 노출(C44). **실제 접점은 `ReportsAnalytics` 클래스가 아니라 핵심 지표 계산부**(기존 `value-metrics` 하위와 단위 등록 파일) — 코드 계획이 정확한 내보내기 지점을 확인해 적는다(검토 R-05) | 기존 라우트·응답 불변 |
| `src/server/main.ts` (변경) | 조립 | 새 단위 생성·라우트 등록. **기존 조립은 U8 생성 결과에서 라우트만 꺼내 쓰므로, 핵심 지표 접점을 쓰려면 그 호출 결과를 변수로 받아 새 단위에 넘기는 변경이 필요하다**(검토 R-05) — 생성 순서는 그대로(U8이 새 단위보다 앞) | 순서 유지, 결과 전달만 추가 |
| `src/server/app-settings/` (변경) | 기존 저장 | 구역 소유자 표에 `baseline`·`baseline-demo` 추가(구역 이름 = 파일 이름) | 쓰기 로직 불변 |
| `eslint.config.js` (변경) | 경계 | 세 방향 행 추가 — 새 폴더→앞 번호 문만, 앞 번호→새 폴더 금지, 화면→새 서버 폴더 금지(보안 설계 품질 게이트 절) | NFR11.231 |
| `vitest.config.ts` (변경) | 품질 | (a) PATH_TARGETS에 순수 5파일 100% 등재(소유 `u23-value-server`), (b) **새 시험 폴더를 server·perf·memory 프로젝트의 포함·제외 목록에 등록**(검토 R-05 — PATH_TARGETS만으로는 시험이 돌지 않는다) | NFR9.231·NFR1.231~241 |

## 실패 영역·격리

- 실패 반경은 이 두 경로의 응답뿐 — 계산 실패가 기존 라우트에 번지지 않는다(별 폴더·별 슬롯).
- 캐시 슬롯이 손상·오염될 여지가 없다(불변 결과를 담고, 키 불일치 시 버린다).
- 저장은 기존 구역 직렬화 안에서 일어나 다른 구역과 경쟁하지 않는다.

## Assumptions & Open Questions

- [assumption] 폴더·파일 이름은 코드 계획에서 기존 서버 단위 명명과 맞춰 최종 확정한다 — 구획(순수 5 + 저장 1 + 조립 1 + 경계 1)과 책임 배분은 이 문서가 고정한다.
