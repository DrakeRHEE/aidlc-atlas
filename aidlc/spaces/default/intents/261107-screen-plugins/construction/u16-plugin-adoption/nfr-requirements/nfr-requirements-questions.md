# 비기능 요구사항 질문 — U16 플러그인 카탈로그·적용 현황

> 입력:
> - 이 단위의 `functional-design/`(BR125~BR128 — 검토 반영판: 캐시 슬롯 분리 필드, 쿼리 없음 네 키, 탭 id)
> - `inception/requirements-analysis/requirements.md`(NFR1: 지난 거버넌스 화면과 같은 시간, 프로젝트 2,000·플러그인 50 제안 / NFR2 새 파일 상한은 U15에서 결정 완료 / NFR7 바이트 동일 / NFR9 / NFR10 지연 묶음)
> - 지난 값: `/plugin-status` 설계 한도 시험(cold 1,000ms·warm 300ms·4MB, `tests/u6-governance/server/perf.test.ts`), U15 폴더당 플러그인 200 한도
> - 실측: 진입 묶음 704,860B(여유 4,750B — U20 뒤)
>
> 묻지 않고 정해 두는 것:
> - **플러그인 50개 제안값을 확정**한다(근거: 시연·실제 모드 수십 개 규모의 4~25배 여유, U15 폴더당 200 한도 안; 판정 규모 시험은 2,000 프로젝트 × 50 열로 잰다).
> - kind=aidlc 응답은 지난 `/plugin-status` 한도(cold 1,000ms·warm 300ms·4MB·CI ×2)를 그대로 쓴다 — "지난 거버넌스 화면과 같은 시간"(NFR1)의 구체화.
> - 새 파일 읽기 없음(판정은 스냅샷 파생) — 크기 상한 결정 불필요(U15 완료).

## Questions

없음. 수치가 모두 지난 한도·인셉션 제안값·U15 결정으로 정해졌다.

## Assumptions & Open Questions

- 없음.
