# 성능 요구사항 — U16 플러그인 카탈로그·적용 현황

> 입력: `functional-design/`(BR125~BR128), `inception/requirements-analysis/requirements.md`(NFR1 — 지난 거버넌스 화면과 같은 시간, 프로젝트 2,000·플러그인 50 제안값), `tests/u6-governance/server/perf.test.ts`(설계 한도: cold 1,000ms·warm 300ms·4MB·CI ×2), 질문 파일(플러그인 50 확정). 번호 `.16x`.

| ID | 요구사항 | 확인 방법 |
|---|---|---|
| NFR1.161 | `GET /aidlc-plugins`와 `GET /plugin-status?kind=aidlc`는 지난 `/plugin-status` 한도 그대로: **입력은 지난 시험과 같은 200 프로젝트 설계 한도 fixture**(검토 M2 — 규모 명시), cold 1,000ms·warm 300ms·응답 4MB 이하(CI ×2, 한도 불변) | 기존 perf 시험 방식의 새 케이스(같은 fixture, aidlc 자료 추가) |
| NFR1.162 | 판정 계산 규모: **새 합성 fixture 확장**(검토 M2 — 기존 200 규모 fixture를 2,000 프로젝트 × 플러그인 열 50으로 늘리고 플러그인 폴더·합성 도장·pluginSelection 자료를 더하는 새 작업)에서 슬롯 채움 1,000ms 이하(cold, CI ×2). 요청 시 슬롯 재사용(warm 300ms). **예비 측정**: 코드 생성 초반에 이 fixture로 한 번 재어 한도 가능성을 확인하고, 못 지키면 한도를 올리지 않고 계산을 고치거나 요청자와 NFR을 재협의한다(team.md) | 판정 규모 시험(fixture는 `beforeAll`, 재는 구간 밖) + 예비 측정 기록 |
| NFR1.166 | 메모리(검토 M2): 2,000 × 50 입력에서 aidlc 분리 필드의 힙 증가분 **10MB 이하**(기존 슬롯 30MB 기준과 별도 측정 — 10만 칸 × 하니스 1~2줄 × 상태·버전·유형 바이트 수준이면 수 MB). 슬롯 통째 버림 정책 불변 | 기존 U6 메모리 시험(`governance.memory.test.ts`)에 2,000×50 케이스 추가(gc 후 heapUsed 차이) |
| NFR1.163 | 쿼리 없는 `/plugin-status`는 성능·바이트 모두 지금과 같다(판정 추가 코드가 그 경로에 얹히지 않음 — 분리 필드 설계) | 바이트 동일 회귀 + 기존 perf 시험 불변 |
| NFR10.161 | 진입 묶음 한도 709,610B 그대로(여유 4,750B). **현실 교정(검토 M1)**: `/plugins` 화면은 지금 진입 묶음에 있다(`register.ts` 정적 import + eager glob — "기존 지연 묶음"은 없음). U16은 **새 지연 경계**를 만든다: PluginsPage의 탭 본문(카드·적용 현황 표·사내 도구 표·배지)을 `React.lazy` 고정 `import()`로 떼어 이름 붙인 청크 `governance-plugins`로 두고, 탭 틀·라우트 등록만 진입에 남긴다. 기존 화면 코드가 청크로 빠지므로 진입은 줄거나 중립이어야 하며(실패 조건: `check:bundle` 한도), 전후·청크 실측을 기록한다. 구현 중간 실측 1회 | `check:bundle`(한도 + 청크 검사) + 코드 요약 |

## Assumptions & Open Questions

- 첫 검토(READY, Major 2·Minor 7) 반영: NFR1.161 입력 200 규모 명시, NFR1.162 fixture 확장 작업·예비 측정·재협의 경로, NFR1.166 메모리 행 신설(M2), NFR10.161 지연 경계 신설과 실패 조건화(M1).
