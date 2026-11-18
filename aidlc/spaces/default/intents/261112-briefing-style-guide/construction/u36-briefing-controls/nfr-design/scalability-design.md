# 확장성 설계 — U36 u36-briefing-controls

> 입력: `nfr-requirements/scalability-requirements.md`(NFR1.366~1.369, NFR6.367), `performance-design.md` PD-1·PD-2·PD-6, 지금 코드(`key.ts` `scopeLangKeyOf` = `[scopeKind, scopeKey, lang]`, `service.ts` 작업 표 `jobs`)

## SCD-1. 동시 요청 (NFR1.367·1.369)

- 작업 표의 열쇠는 지금처럼 `scopeLangKeyOf`(범위 종류, 범위 키, 언어)다. 같은 (범위, 언어)는 packHash가 달라도 한 작업에 합류한다.
- 상한 판정 → 장부 기억 배열에 더함 → `jobs.set`이 한 동기 구간이다(PD-1). 그래서 서로 다른 (범위, 언어)의 POST N개가 남은 횟수 r에서 함께 와도 min(N, r)개만 지난다. Node는 한 스레드라 그 구간을 다른 요청이 끼어들지 못한다.
- 미리보기는 `jobs`에 같은 열쇠가 있으면 `running: true`를 싣는다. 묶음 빌드 전에 본다.

## SCD-2. 크기 (NFR1.366·1.368)

| 것 | 상한 | 설계 |
|---|---|---|
| 미리보기 응답 | 160KB | pack은 들여쓰기 없이 보낸다. 입력 토큰 상한(40,000)이 데이터 영역을 약 120,000자 이하로 묶는다 |
| 장부 | 200개, 16KB | 쓸 때마다 창 밖을 지우고(`pruneWindow`), 200개를 넘으면 오래된 것부터 지운다 |
| 샘플 파일 | 32KB | 여섯 편. 시험이 크기를 본다 |
| 샘플 기억 | 여섯 칸 | `Map`. '보임' 표시도 같은 여섯 칸의 집합 |

## SCD-3. 늘지 않는 상태 (NFR6.367)

동의와 장부는 앱 전체에서 하나다. 스페이스·인텐트 수가 늘어도 새 상태는 늘지 않는다. 작업 표와 실패 기억(15분)은 U33 그대로다.
