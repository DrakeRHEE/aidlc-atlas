# 기술 선택과 그 밖의 비기능 요구 — U30 u30-shared-helpers

> 입력: `construction/u30-shared-helpers/functional-design/functional-spec.md`·`rules.md`, `inception/requirements-analysis/requirements.md`(NFR1·NFR5·NFR6·NFR7·NFR8·NFR9·NFR11), `inception/contract-design/contract-summary.md`(C58), 코드 지식 베이스 `aidlc/spaces/default/codekb/aidlc-atlas/technology-stack.md`, 확정 팀 관행(Testing Posture, Code Style).
>
> 종류가 library라 성능·확장·신뢰성·관측 문서는 따로 두지 않는다. 그 범주에서 이 단위에 걸리는 요구는 아래 2절에 함께 적는다.

## 1. 기술 선택

| 항목 | 선택 | 근거 |
|---|---|---|
| 언어 | TypeScript(지금 그대로) | 서버·화면 모두 TypeScript |
| 서버 헬퍼 | `src/server/snapshot/` 안의 함수 하나와 다시 표시 하나 | ADR-009. 서버 단위들이 이미 snapshot에서 가져온다 |
| 화면 훅 | React 훅(`useState`·`useEffect`·`useCallback`), `src/web/app-shell/` 안 | ADR-009. 지금 훅들과 같은 도구, 셸 문맥(dataVersion)을 쓴다 |
| 지연 자리 | React `lazy`·`Suspense`·Error Boundary 클래스, Cloudscape `Box`·`Button`·`SpaceBetween` | 지금 LazyCostCharts·ReportChartsSlot과 같은 도구 |
| 시험 | Vitest(서버 프로젝트, 웹 프로젝트 jsdom + Testing Library) | 팀 관행 |
| 새 실행 의존 | 없음 | NFR7 |

## 2. 그 밖의 비기능 요구

| ID | 요구 | 판정 기준 |
|---|---|---|
| NFR1.301 | 헬퍼로 옮겨도 기존 시간 한도와 perf 시험이 그대로 통과한다. 헬퍼는 시도마다 await를 하나 더하는 것 말고 입출력을 더하지 않는다. | perf 프로젝트 6파일과 기존 시간 시험 녹색 |
| NFR5.301 | 옮긴 서버 문의 응답 모양·값·상태 코드는 같다. | 옮긴 9개 파일의 기존 시험이 단언 수를 줄이지 않고 통과(코드 요약에 파일별 단언 수 전/후) |
| NFR5.302 | 옮긴 화면 자리의 문구·data-testid·접근성 이름은 같다. 바뀌는 것이 있으면(예: 공유 키 끝의 `#0`, 중지 처리) 이유를 코드 요약에 적고 시험 기대값만 고친다. | 옮긴 6개 화면 파일의 시험과 e2e가 단언 수를 줄이지 않고 통과 |
| NFR6.301 | 재시도가 다 떨어졌을 때 자리마다 지금과 같은 오류를 던진다. 시도 안의 오류는 재시도하지 않는다. | 재시도 헬퍼 단위 시험: 다시 표시 5번 → policy 오류, 시도가 던짐 → 그대로 던짐, 세 번째에 값 → 값 |
| NFR8.301 | 진입 묶음이 한도 709,610B를 CI 숫자로 넘지 않는다. 헬퍼가 진입 쪽(app-shell)에 들어가므로 커밋 전에 Node 22로 잰다(전달 계획 Q2 A). 쌍둥이 두 쌍을 모으면 진입 쪽 코드가 줄 것으로 보지만 재서 적는다. | `node scripts/check-bundle.mjs`(Node 22) 통과, 전/후 바이트를 코드 요약에 |
| NFR9.301 | 새 헬퍼 파일 셋(서버 재시도, 화면 훅, 지연 자리)은 경로 95% 이상이고, 이 단위의 시험만으로 덮는다. 줄 커버리지 80%와 기존 PATH_TARGETS 48곳은 그대로다. | `vitest.config.ts` PATH_TARGETS에 세 항목 추가, verify 통과 |
| NFR11.301 | 공용 코드의 위치는 ADR-009대로다. 단위 사이에 새 가져오기 경계가 필요 없고, "TWIN FILE" 주석과 쌍둥이 유지 부담이 없어진다. | 린트 통과, `TWIN FILE` 문자열이 src에 0건 |

## 3. 걸리지 않는 요구

- NFR3(접근성): 지연 자리의 aria-live와 버튼 이름은 지금 그대로다(NFR5.302가 확인). 새 화면이 없다.
- NFR4(국제화): 새 문구가 없다. 문구는 부르는 쪽 메시지 키 그대로다.
- NFR10(비용 통제)·NFR12(검증 기록): 브리핑·Build and Test 몫이다.
