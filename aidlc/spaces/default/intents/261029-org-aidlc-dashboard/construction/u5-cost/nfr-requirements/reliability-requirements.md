# 신뢰성 요구 — U5 비용

> 입력: `inception/requirements-analysis/requirements.md`(NFR6~NFR11), `construction/u5-cost/functional-design/rules.md`(BR36~BR43), U1~U4 `reliability-requirements.md`(그대로 유효).

| ID | 요구 | 확인 방법 |
|---|---|---|
| NFR6.41 | 깨진 비용 필드(Cost USD 형식, By Model·By Agent 조각)가 있어도 인텐트·화면이 멈추지 않는다. 그 단계는 비용 없이 '끝난 단계'로 두고 수를 센다 (BR36.3~BR36.5) | 시험: 각 깨진 형식 |
| NFR6.42 | 금액은 센트 정수로만 더한다(부동소수 덧셈 없음). 같은 입력에 같은 출력이다. 성질(level별): (a) level = org·project·space(key 있음/없음)와 level = intent는 아니고 줄이 인텐트인 경우 — totalCents = null이 아닌 줄 금액의 합, 전체 excludedIntentCount = 줄 excludedIntentCount의 합. (b) 모든 level — 전체 순위(모든 쪽)의 금액 합 = totalCents. (c) level = intent + key — 단계 줄 금액의 합 = 그 인텐트 금액. (d) 모든 level — 모델 몫(null 아님) 합 + modelRoundingDiffCents = totalCents, 에이전트 몫 합 + agentRoundingDiffCents = totalCents (BR39.1, BR39.2, BR40.1) | 단위 시험 + 무작위 입력 속성 시험(시드 고정, 500번, 새 의존 없이 직접 만든 시드 생성기) |
| NFR6.47 | 센트 값은 안전 정수 범위 안에서만 다룬다. 글자에서 만든 한 단계 센트가 10^10(1억 달러)을 넘거나 `Number.isSafeInteger`가 아니면 깨진 비용 필드로 센다(BR36.3에 더함). 합산 결과도 `Number.isSafeInteger`로 검사하고, 넘치면 그 단계를 깨진 것으로 보고 빼서 다시 더한다 | 시험: 30자리 금액, `1e3`, 10^10 센트 경계(10000000000 통과·그 +1 깨짐) |
| NFR6.43 | 비용 캐시는 snapshotId 또는 계층 상태(조직 지정)가 바뀌면 다음 요청에서 다시 만든다. 기간에 따라 바뀌는 상태는 캐시하지 않는다 (BR40.4) | 시험: 스냅샷 바꿔 끼우기·조직 지정 저장 뒤 새 값 |
| NFR6.44 | 실제 기록 형식의 고정 시험 입력(이 저장소 기록과 같은 모양: 반올림 차이, `null`, 같은 클론의 같은 단계 완료 둘, Unit만 다른 완료 둘, 줄어드는 누적값, 클론 둘, 기간 밖 기록)으로 규칙을 검증한다. 값은 지어낸 것이다 | 시험 |
| NFR8.5 | 기간 경계는 서버 프로세스의 시간대로 날짜를 정하고 응답 `meta.timeZone`에 싣는다. 시간대와 현재 시각은 주입할 수 있다 | 시험: `Asia/Seoul`·`UTC`에서 월말 23:59 UTC 단계 완료가 다른 달에 속함, 일광절약 시간대(America/New_York) 경계 |
| NFR10.7 | 빈 상태는 오류와 다르게 글로 알린다(U3 NFR10.5). U5 몫: 'Claude Code 작업이 없어 비용 정보가 없습니다', '이 기간에는 비용이 없습니다', '정보 없음'(+ 이유), '불러오지 못함'(칸 하나만) | 화면 시험 |
| NFR11.7 | 비용 필드 해석은 `src/server/u5-cost/` 안에만 있다(BR43.1). U7·U8은 C6 API나 `costSummary(...)` 함수로만 받는다 | 린트(`no-restricted-imports`로 U5 내부 파일 import 금지) + 리뷰 |
| NFR9.12 | 전체 줄 커버리지 80% 이상 유지. 비용 계산 폴더 `src/server/u5-cost/ledger/`는 줄 커버리지 95% 이상(금액 계산이라 이 단위의 경로 목표). `vitest.config.ts`에 경로 임계값 `'src/server/u5-cost/ledger/**': { lines: 95 }`과 `tests/u5-cost/**` include를 더한다(전체 80은 그대로) | `vitest` 커버리지 |
| NFR7.12 | 비중 막대는 막대마다 이름·금액·비율을 글자로 함께 보이고(색만으로 구분하지 않음, 글자 12px 이상), 같은 내용을 표로 읽을 수 있다. 막대와 배경의 명암비 3:1 이상(라이트·다크). 추정치 표시 '*'는 스크린 리더가 '추정치'로 읽는다. 표 줄 이동(BR41.4)은 줄 안의 링크로 하여 Tab·Enter로 된다. 라이트·다크 모두 axe 심각·중대 0 (AC3.4.2) | 끝-끝 시험(axe, 키보드 이동) + 접근성 트리 확인 + 명암비 수동 점검(색 값 계산을 시험 한 개로) |
| NFR7.13 | U5 문구는 ko·en 모두 채운다. 모델·에이전트 이름은 번역하지 않는다('main'만 '주 대화'/'Main conversation') | 시험: en 묶음 빠진 키 0 |

## Assumptions & Open Questions

- 열린 질문(기능 명세에서 이어짐): Construction이 작업트리에서 돌 때 기록 도구의 원장이 작업트리마다 따로이면 같은 클론의 같은 단계가 다른 누적값을 가질 수 있어 BR36.2의 '마지막 값만'이 틀릴 수 있다. 코드 생성 단계에서 기록 도구 코드로 확인하고, 그 전까지는 NFR6.46의 줄어든 누적값 수가 신호다.
