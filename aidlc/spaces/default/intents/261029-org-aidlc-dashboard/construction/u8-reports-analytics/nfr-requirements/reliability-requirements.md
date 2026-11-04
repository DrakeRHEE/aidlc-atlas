# 신뢰성 요구 — U8 보고와 분석

> 입력: `inception/requirements-analysis/requirements.md`(NFR6~NFR11), `construction/u8-reports-analytics/functional-design/rules.md`(BR61~BR69), U1~U7 `reliability-requirements.md`(그대로 유효).

| ID | 요구 | 확인 방법 |
|---|---|---|
| NFR6.63 | 같은 스냅샷 한 번으로 계산한다: U4 view, U5 `summary()`의 view.snapshot, U6 view의 snapshotId가 지금 스냅샷과 같을 때만 답하고, 5번 넘게 어긋나면 409 READ_IN_PROGRESS (BR68.1) | 시험: 중간에 스냅샷 바꿔 끼우기, 5번 어긋남 |
| NFR6.64 | 같은 입력에 같은 결과: 정렬은 모두 끝까지 정해진 순서(숫자 → 날짜 → 글자 코드 단위), 시계는 서버가 한 번 읽어 now로 넘김, C12 기간 함수는 순수 함수 (BR62~BR67, BR68.4) | 단위 시험: 입력 순서를 섞어도 같은 결과, 같은 now 두 번 |
| NFR6.65 | 시간 정의 일치: 기간이 모든 기록을 덮고 진행 중 실행이 없으면 기간 요약의 인텐트 경과·대기 = U4 `/decisions/totals`, `periodIntentTotal` = `intentTotal`. 조직 줄 합 = 전체(반올림 전 값) (BR62.3, BR62.4, BR62.6) | 단위·통합 시험 |
| NFR6.66 | 깨진 값에도 멈추지 않는다: 깨진 지적 처리 기록은 세지 않음, `reportPeriod`가 깨졌으면 지난주, 끝난 시각 없는 완료 인텐트는 completedWithoutTime, 비용 정보 없음은 null — 어느 경우도 500이 아니다 (BR61.1, BR62.1, BR62.4, BR65.1) | 시험: 각 경우 |
| NFR6.67 | 내보내기 실패는 부분 파일을 남기지 않는다: 그리기·불러오기가 실패하면 내려받기를 시작하지 않고 오류 알림, 버튼은 다시 누를 수 있다 (BR63.1) | 화면 시험(그리기 실패 대역) |
| NFR6.68 | C12 확장(BR68.4)과 샘플 조각(BR68.3) 뒤에도 앞 단위 시험이 통과한다: C12 기존 함수 결과 그대로(U4 시험), 기존 샘플 감사 기록 파일의 해시 그대로, 숫자가 바뀌는 시험은 기대값만 고침(확인 수 유지), `demo:audit:check` 통과 | U2~U7 시험, 생성 전후 해시 비교 |
| NFR8.8 | 기간 경계는 서버 시간대(U5 `CostLedger.timeZone` 하나) 기준, 시각 비교는 UTC 밀리초 (BR61.1, BR61.2) | 시험은 프로세스 `TZ`를 바꾸지 않고 시간대 값을 서버 구성 요소(CostLedger·U8)에 직접 넣는다. 각 경우의 기대 startMs·endMs는 시험에 숫자로 고정한다: 자정이 없는 날 — America/Sao_Paulo 2018-11-04(00:00→01:00, 그날 시작 = 01:00 -02:00), Asia/Beirut 2026-03-29(00:00 서머타임 시작); 25시간인 날(되풀이 시간 23시, 자정은 한 번) — Asia/Beirut 2026-10-24; 자정이 두 번인 날 — America/Havana 2026-11-01(BR61.2의 '첫 번째 00:00'을 씀, startMs 04:00Z); 02:00 전환 — Europe/Berlin 2026-03-29(23시간), 2026-10-25(25시간); 고정 기준선 — Asia/Seoul; 월요일 시작 주가 달·해를 넘음 — 2026-12-28 주(2027-01-03까지) |
| NFR10.10 | 빈 상태는 오류와 다르게 글로 알린다. U8 몫: '이 기간에는 활동이 없습니다'(+ 진행 중이던 인텐트 줄), '비용 정보 없음', '커버리지 정보 없음', '학습된 규칙이 아직 없습니다', 적용률 '—'(이유), 병목 줄 없음 '이 기간에 승인 대기 기록이 없습니다' | 화면 시험 |
| NFR11.10 | 보고·분석 계산은 `src/server/u8-reports-analytics/`에만, 시간 계산은 C12(`src/shared/time-rules/`)에만, 기록 해석은 U2 `src/server/record-reader/`에만. U8은 U4·U5·U6·U7 입구(`index.ts`)로만 받고, 앞 단위는 U8을 가져오지 않는다. `eslint.config.js`: `src/server/u8-reports-analytics/**` 블록(U5~U7 제한을 다시 적음 — flat config는 뒤 블록이 덮음), 앞 단위 블록에 U8 금지 더함, `html-to-image`·`jspdf` 가져오기는 `src/**` 전체에서 금지하고 `src/web/u8-reports-analytics/export/render.ts`에서만 풂 | 린트(`no-restricted-imports`) + `lint-boundaries` 시험 |
| NFR9.15 | 전체 줄 커버리지 80% 이상 유지. 경로 목표 95%(보고 숫자와 파일 형식이 사실 표시라 이 단위의 경로 목표): `src/server/u8-reports-analytics/calc/**`, `src/web/u8-reports-analytics/export/{csv,markdown,escape,pages}.ts` — `vitest.config.ts` `coverage.thresholds`에 glob 두 줄을 더한다. 그리기 라이브러리를 감싼 `src/web/u8-reports-analytics/export/render.ts` 하나만 `coverage.exclude`에 더한다(전체 80% 계산에서도 빠짐 — 파일이 작아 영향은 1% 미만, 끝-끝 시험이 덮음). 시험 폴더는 `tests/u8-reports-analytics/{server,web}`, DOM 없는 화면 순수 함수 시험은 U7과 같이 `*.test.ts`로 `server` 프로젝트에, 화면 시험은 `*.test.tsx`로 `web` 프로젝트에 넣는다(include 넓힘). C12 기존 경로 기준 95%도 그대로 | `vitest` 커버리지 |
| NFR7.18 | 접근성: 탭·기간 고르기·정렬·내보내기 버튼을 키보드로 모두 쓴다. 품질 막대·비중 막대는 같은 값의 표와 글자 값을 함께 보이고(색만으로 뜻을 전하지 않음), 막대 안 글자는 12px 이상. 내보내기 중 버튼은 `aria-busy`, 결과는 낭독 알림. 라이트·다크 axe 심각·중대 0 | 끝-끝 시험 + 화면 시험 |
| NFR7.19 | U8 문구는 ko·en 모두 채운다(`u8.*`). 조직 이름·단계 slug·학습 규칙 글은 번역하지 않는다. 내보낸 파일은 지금 화면 언어로 | 시험: en 묶음 빠진 키 0, en으로 내보낸 CSV 합계 줄 'Total' |

## Assumptions & Open Questions

None.
