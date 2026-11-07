# 외부 의존 지도 — 화면 재구성·플러그인 인텐트

> 입력: 이 단계의 `bolt-plan.md`(B1~B7), `inception/requirements-analysis/requirements.md`(NFR4 실제 데이터 금지, NFR10 새 실행 의존 없음), `inception/contract-design/contract-summary.md`(바깥에 여는 API 없음), team.md(1인 개발, GitHub Actions).
>
> **Bolt**는 작업 단위 하나를 설계부터 코드·시험까지 끝내 `main`에 커밋하는 한 번의 구축 회차다.

## 요약

**기다려야 할 바깥 의존은 없다.**
- 새 실행 의존을 더하지 않는다(NFR10).
- 사내 데이터를 쓰지 않는다. 샘플은 지어낸 값이다(NFR4).
- 다른 팀의 넘김이나 승인 대기도 없다.
- 플러그인 기록 형식은 요청자가 준 참고 자료의 실측값을 그대로 쓴다. 다시 조사하지 않는다.

## 확인해 둘 바깥 요소

| 요소 | 주인 | 걸리는 시간 | 막는 Bolt | 늦어지면 |
|---|---|---|---|---|
| GitHub Actions(푸시 뒤 Node 22·24 `verify`, `npm audit`) | GitHub(저장소 `DrakeRHEE/aidlc-atlas`) | 푸시마다 몇 분 | 모든 Bolt의 "푸시 뒤 확인" | 로컬 `npm run verify`가 병합 조건이므로 다음 Bolt는 계속한다. 실패하면 고치는 커밋을 따로 남긴다(fix-forward) |
| `v0.3.0` 태그를 붙일 CI 통과 커밋 | GitHub Actions | 마지막 푸시 뒤 몇 분 | 인텐트 끝 | 통과할 때까지 태그를 붙이지 않는다 |
| 공식 플러그인 문서의 열린 질문(오버레이 효과 문구, `source-changed`) | AI-DLC 프레임워크 문서 | 없음(문서 그대로 읽음) | B2 | Functional Design에서 우선안(문구 고정, "버전 다름"만)으로 정한다 |

## Assumptions & Open Questions

- [assumption] 이 인텐트에서 실제 모드에는 합성된 플러그인이 없다. 실제 사내 저장소의 기록을 기다리지 않고, 시연과 시험은 샘플 모드로 한다.
