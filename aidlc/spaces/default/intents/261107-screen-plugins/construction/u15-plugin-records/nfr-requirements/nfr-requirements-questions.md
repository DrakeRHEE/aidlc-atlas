# 비기능 요구사항 질문 — U15 플러그인 기록 읽기

> 입력:
> - 이 단위의 `functional-design/`(BR107~BR114, 크기 한도는 이 단계로 넘김)
> - `inception/requirements-analysis/requirements.md`(NFR1 성능: 앱 시작 3초, 플러그인 50개 제안값 / NFR2 새 파일에도 경로 안전·읽기 전용·크기 상한 / NFR6 깨진 파일만 빠짐)
> - `inception/contract-design/contract-summary.md`(열린 질문: 크기 상한, 시간 한도, 폴더당 플러그인 수)
> - `aidlc/spaces/default/codekb/aidlc-atlas/technology-stack.md`
> - 지금 코드의 한도: 출처마다 10초·동시 파일 작업 2개(`limit.ts`), `source-manifest.json` 256KB, `repos.json` 1MB·1,000개, 추적 파일 1MB, 요약 2MB, 인텐트 하나 200파일·16MB
> - 실측: `stage-graph.json` 노드 33개 = 91,424바이트, 매니페스트는 1KB 아래
>
> 묻지 않고 정해 두는 것:
> - 출처마다 10초, 동시 파일 작업 2개라는 지금 한도를 플러그인 폴더 출처에도 그대로 쓴다.
> - 새 실행 의존은 없다(NFR10).
> - 보안 요구(읽기 전용, 루트 밖 링크 거부, 기록 글자는 글자로만)는 지난 규칙 그대로다.

## Question 1
새 파일 종류의 크기 한도를 아래 값으로 할까요? (넘는 파일은 그 파일만 빠지고 `too-large` 하나)

| 파일 | 제안 한도 | 근거 |
|---|---|---|
| `.aidlc-plugin/plugin.json` | 64KB | 실측 1KB 미만, 64배 여유 |
| `stages/*.md`·`contributions/*.md` frontmatter | 파일 앞 16KB만 읽음 | frontmatter만 필요 |
| 플러그인 하나의 단계·오버레이 파일 수 | 200개 | 넘으면 이름순 앞 200개 + `too-many-files` 하나 |
| `plugin-compose-*.json` | 16KB | 실측 4개 필드 |
| `stage-graph.json` | 2MB | 실측 노드 33개에 91KB, 약 22배 여유 |
| `harness.json` | 지금 규칙 그대로(바꾸지 않음) | 한 번만 읽음(BR110.3) |

A. 위 값으로 한다 (추천)
B. 모두 지금 `source-manifest.json`처럼 256KB 하나로 맞춘다(`stage-graph.json`만 2MB)
X. Other (please specify)

[Answer]: A

## Question 2
플러그인 폴더 하나에 플러그인이 많을 때는 어떻게 할까요? (NFR1 제안 규모: 플러그인 50개)

A. 폴더 하나에 200개까지 읽는다. 넘으면 폴더 이름순 앞 200개만 읽고 `too-many-files` 읽기 문제 하나를 센다. 다시 읽기 때 늘어나는 시간은 샘플 모드에서 200ms 이하, 플러그인 200개 폴더에서 1초 이하를 목표로 한다(앱 시작 3초 목표는 그대로) (추천)
B. 개수 한도를 두지 않고, 출처 10초 한도만 쓴다
X. Other (please specify)

[Answer]: A
