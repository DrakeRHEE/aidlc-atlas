# 단위 시험 안내 — u23-value-server

## 러너·설정

기존 Vitest 체계: **server 프로젝트**(Node 환경 — 순수 계산·저장·라우트), **perf 프로젝트**(실제 시계, 파일 단독 실행), **memory 프로젝트**(`--expose-gc`). 새 러너·새 의존 없음. 이 단위의 시험은 전부 `tests/u23-value-server/` 아래에 두고, Step 1에서 세 프로젝트의 포함 목록에 이 폴더를 등록한다.

## 이 단위 시험 실행 (단위 한정 명령)

```bash
npx vitest run --project server tests/u23-value-server
```

성능·메모리 시험은 각자의 프로젝트에서 따로 돈다(파일 단독 실행 체계 때문):

```bash
npx vitest run --project perf tests/u23-value-server
npx vitest run --project memory tests/u23-value-server
```

첫 시험 작성 전에 위 명령들이 도는지 확인한다(기존 러너라 등록 확인만 — 시험 0개면 "no tests" 통과 확인).

## 예상 시험 (약 62 + perf 3 + memory 1)

| 파일 | 내용 | 수 |
|---|---|---|
| baseline-store.test.ts | 검증 전 분기(0·음수·NaN·목록 밖 통화·여분 필드), 모드별 구역 분리, 샘플 기본값, **손상 파일 GET 뒤 파일 이름 불변**, 저장 뒤 updatedAt 증가 | ~14 |
| leverage.test.ts | 배수·available, 분모 0, 인텐트 범위 delta 생략, 델타 4상태(new·none·up·down), pct 식 | ~8 |
| scale.test.ts | 규모 묶음, 추적 없음 분기, testMetrics 함께-있거나-없음 | ~6 |
| savings.test.ts | 4상태(unset·currency-mismatch·estimated·non-positive), 누적 범위 수식, 센트 half-up, basis 항목·범위 표시 | ~9 |
| lead.test.ts | 조각 5종 성립·불성립, 추적률 100% 미만 단서, 비용 단서, 전 조각 공백 | ~7 |
| assurance.test.ts | 4항목 분모·분자 조건(자동 승인 제외·git 추정 제외·해석 불가 처분 제외·원문만 승인 제외), pct 백분율, 분모 0 | ~12 |
| routes.test.ts | 두 경로 정상·필수 필드, 404·409·400 사유 코드, no-store 헤더, Host·Origin·content-type·큰 본문 거절, 조회 후 데이터 폴더·출처 불변 | ~16 |
| perf: value-insights.perf.test.ts | 조직 cold/warm, 인텐트 cold/warm, 기준선 GET·PUT, 응답 바이트 | 3케이스 |
| memory: value-insights.memory.test.ts | 캐시 전체 5MB, 슬롯 20 유지(21회 조회) | 1케이스 |

## 커버리지 목표

- 프로젝트 줄 커버리지 80% 바닥과 경로별 기준(PATH_TARGETS — 이 단위가 순수 5파일 `leverage.ts`·`scale.ts`·`savings.ts`·`lead.ts`·`assurance.ts`를 소유 단위 `u23-value-server`로 **100%** 등재)은 **Build and Test가 전체 스위트에서 판정**한다. 단위 한정 실행에서 전체 임계값이 다른 단위 소스 때문에 비켜가도 그것은 실패한 시험이 아니다 — 임계값 때문에 비정상 종료할 수 있는 실행은 위 server 명령 하나로 두고 뒤에 이어지는 단계를 두지 않는다.
- 이 단위 소유 5개 경로는 단위 실행에서도 100%여야 한다(소유 단위 정의 — team.md).

## 모킹·시험 데이터

- 앞 번호 단위의 문은 **시험 더블(stub)**로 주입한다 — 실제 U3~U9를 띄우지 않고 필요한 값만 주는 객체를 넘긴다(기존 서버 단위 시험 방식). 라우트 시험은 실제 Fastify 앱 + 스텁 문으로 띄운다.
- 기준선 저장 시험은 **실제 임시 데이터 폴더**를 쓴다(원자 쓰기·격리 동작을 진짜로 확인하기 위해).
- perf·memory는 기존 2,000 인텐트 fixture를 재사용하고 `beforeAll`에서 준비한다(재는 구간 밖).
- 시험 데이터는 전부 지어낸 값(NFR4) — 실제 사내 수치·이름 금지.
