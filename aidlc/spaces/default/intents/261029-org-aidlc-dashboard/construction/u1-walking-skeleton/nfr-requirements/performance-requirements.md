# 성능 요구 — U1 걷는 뼈대

> 입력: `inception/requirements-analysis/requirements.md`(NFR1: 첫 표시 3초, 화면 이동 1초), `construction/u1-walking-skeleton/functional-design/functional-spec.md`(W1 시작, W4 둘러보기), `tech-stack-decisions.md`.

측정 조건: 이 컴퓨터(개발용 노트북), 고정 데모 기록 + 저장소 자신. `npm start`는 `npm run build`(화면 빌드·서버 컴파일) 뒤 `npm run serve`(빌드된 결과로 서버 실행)를 차례로 부른다(tech-stack-decisions.md). 아래 시간 목표는 **빌드를 뺀 `npm run serve` 구간**을 잰다. 빌드는 코드가 바뀔 때만 필요한 준비 단계라 별도로 둔다(NFR1.9).

GitHub Actions처럼 느린 환경에서는 끝-끝 시험의 시간 판정에 2배 여유를 둔다(`CI=true`일 때). 기준값은 이 컴퓨터의 숫자다.

| ID | 요구 | 목표 | 확인 방법 |
|---|---|---|---|
| NFR1.1 | `npm run serve` 프로세스 시작부터 요청을 받을 때까지(기록 읽기 포함). 모든 출처가 정상일 때의 목표다. 멈춘 출처가 있으면 읽기 제한(10초, NFR6.8) 뒤에 뜨고, 제한을 넘긴 읽기의 결과는 버린다 | 3초 이내 (정상 출처) | 끝-끝 시험이 `serve` 실행부터 `/api/v1/health` 200까지 잰다 |
| NFR1.9 | `npm start` 전체(처음 빌드 포함) | 정보용으로 잰다(목표 없음). 빌드 결과가 최신이면 빌드를 건너뛴다 | 끝-끝 시험 준비 단계의 출력 |
| NFR1.2 | 첫 화면(전체 인텐트 목록) 표시 | 브라우저에서 주소를 연 뒤 3초 이내 | Playwright: 목록 첫 행이 보일 때까지 |
| NFR1.3 | 트리에서 조직·프로젝트·팀을 고를 때 목록 전환 | 1초 이내 (BR5.3) | Playwright: 클릭부터 목록 갱신까지 |
| NFR1.4 | 목록·계층 API 응답 | 데모 규모에서 한 요청 200ms 이내 | 통합 시험: `inject`로 잰 처리 시간 |
| NFR1.5 | 시연 규모에서의 읽기 | 인텐트 100개(합성 기록)를 2초 이내에 읽음 | 통합 시험: 시험 안에서 임시 폴더에 합성 워크스페이스를 만들어 잰다(저장소에 커밋하지 않음) |

- 감사 기록 2만 건 다시 읽기(NFR1의 10초)는 감사 기록을 읽는 U2에서 잰다.
- 화면 묶음 크기는 따로 목표를 두지 않는다(로컬 실행). 다만 첫 화면 3초를 넘기면 이 표가 실패로 잡는다.

## Assumptions & Open Questions

None.
