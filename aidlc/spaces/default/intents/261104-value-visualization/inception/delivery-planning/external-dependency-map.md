# 외부 의존 — 시각화 개선 인텐트

> 입력: `bolt-plan.md`, `inception/requirements-analysis/requirements.md`(4절 제약: 새 쓰기·새 네트워크 연결 없음, 새 실행 의존 최소화), `inception/contract-design/contract-summary.md`(바깥 API 없음), team.md(Deployment: 로컬 실행만, 태그는 GitHub Actions 통과 커밋에만).
>
> **Bolt**는 한 번의 구축 회차(작업 단위 하나를 설계부터 코드·시험까지 끝내 커밋)다.

## 기다려야 하는 바깥 일

없다. 모든 Bolt는 이 저장소 안에서 AI와 요청자만으로 끝난다.

- 새 실행 의존 없음: 차트 부품은 이미 설치된 `@cloudscape-design/components` 안에 있다.
- 바깥 API·데이터·다른 팀 넘김 없음: 데이터는 지금 기록 출처(샘플, 이 저장소, 로컬 폴더)뿐이고, 샘플 추적 기록은 지어낸 값으로 직접 만든다(project.md 금지 규칙).
- 승인: 요청자 한 사람(같은 자리에서 바로).

## 쓰는 바깥 서비스

| 항목 | 주인 | 쓰는 Bolt | 걸리는 시간 | 늦어지면 |
|---|---|---|---|---|
| GitHub Actions(`main` 푸시 뒤 같은 `verify`를 Node 22·24로, `npm audit`) | GitHub(요청자 저장소 `DrakeRHEE/aidlc-atlas`) | B1~B6 모두(푸시 뒤), `v0.2.0` 태그 | 실행 한 번 수 분 | 로컬 `npm run verify`가 병합 전 검사라 다음 Bolt를 막지 않는다. 실패하면 다음 Bolt 전에 고친다(fix-forward, team.md). 태그는 통과할 때까지 미룬다 |
