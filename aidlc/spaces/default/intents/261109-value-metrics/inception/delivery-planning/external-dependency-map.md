# 외부 의존 지도 — 가치 파생 지표와 화면 다듬기

> 입력: `bolt-plan.md`, `inception/contract-design/contract-summary.md`, `inception/requirements-analysis/requirements.md`(NFR10 — 새 실행 의존 금지).

**외부 의존 없음.** 모든 Bolt가 이 저장소 안에서 끝난다:

- 외부 API·다른 팀 산출물·승인 대기·데이터 제공 창구 없음 — 전부 로컬 127.0.0.1 앱.
- 새 실행 의존·차트 라이브러리·폰트 금지(NFR10) — `package.json` 무변경이 목표.
- 유일한 외부 접점은 **GitHub Actions**(푸시 후 CI): 차단 요소가 아니라 사후 검증이며, 실패 시 fix-forward(team.md). 시연 태그 `v0.4.0`은 CI 통과 커밋에만 붙인다.

## Assumptions & Open Questions

- 없음.
