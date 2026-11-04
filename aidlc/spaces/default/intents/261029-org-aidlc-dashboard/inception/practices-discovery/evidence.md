# 근거 — Practices Discovery

> 작성: 리드(`aidlc-pipeline-deploy-agent`). 지원 에이전트 없음(이 범위는 협업자 끔), 따라서 기여 파일도 없다. 단계 2 리드 초안을 쓰고, 인터뷰(`practices-discovery-questions.md`, Q1–Q10 모두 A, 종합 요약 "Looks correct"로 확인)를 반영해 최종 통합했다.

## 1. 살펴본 것

| 대상 | 확인한 내용 |
|------|-------------|
| `aidlc/spaces/default/intents/261029-org-aidlc-dashboard/aidlc-state.md` | 프로젝트 유형 Greenfield, 범위 `mvp`, 테스트 전략 `Standard`, 운영 단계 전체 SKIP, Construction 체크포인트 사용, 반복 방식 unit-major, 직렬 실행 |
| `.claude/scopes/aidlc-mvp.md` | `skeleton: on`, `collaborators: off`, 운영 단계 생략 |
| `aidlc/spaces/default/memory/org.md` | 다섯 절(Way of Working, Walking Skeleton, Testing Posture, Deployment, Code Style)의 프레임워크 기본값 — 인터뷰 제안 답으로 사용 |
| `aidlc/spaces/default/memory/team.md`, `project.md` | 모든 절이 빈 템플릿 → 확정된 팀 관행 없음, 재실행 기준선 없음 |
| `aidlc/spaces/default/memory/phases/inception.md` | 요구사항 검증 가능성, ADR 대안 기록, 추적성 규칙 (이 단계에는 직접 적용 대상이 적음) |
| 저장소 Git 상태 | 브랜치 `main`, 커밋 없음(`HEAD` 없음), 원격 `origin` = `https://github.com/DrakeRHEE/aidlc-atlas.git` |
| 저장소 파일 | 애플리케이션 코드, CI 설정(`.github/workflows/` 등), 포매터·린터 설정 없음. `.claude/`, `aidlc/`, `.gitignore`, `.mcp.json`, `aidlc.settings.json`만 있음 |
| `ideation/intent-capture/intent-statement.md` | 조회 전용, 실제 데이터 + 데모 데이터 모드, 요청자가 AI-DLC 교육·시연 담당 |
| `ideation/feasibility/feasibility-assessment.md`, `constraint-register.md` | C-O1(1인 + AI, 수 주), C-O2(첫 버전 로컬 실행, 이후 사내 AWS 웹앱), C-R2(데모·실제 데이터 구분), C-R3(비밀 값은 코드 밖) |
| `ideation/scope-definition/scope-document.md` | 마감 약 2026-11-29, 만드는 순서(데모 데이터 → 수집 → …), Must 과다 위험 |
| `aidlc/spaces/default/knowledge/aidlc-shared/deferred-backlog.md` | 사내 AWS 웹앱 전환·알림 발송 등은 다음 인텐트. "프로젝트 = AI-DLC 워크스페이스" |
| 리드 지식 파일 (`branching-strategies.md`, `cicd-patterns.md`, `deployment-strategies.md`) | 트렁크 기반이 새 프로젝트 기본값, 품질 게이트(린트 0건, 커버리지 80%), 지속적 전달 권장 |
| `practices-discovery-questions.md` | 인터뷰 10문항 답과 종합 요약 확인 |

## 2. 추론한 것 (인터뷰 전)

- **작업 방식**: 근거가 될 Git 이력이 없다. 1인 개발이고 AI-DLC 워크트리가 트렁크 기반에 맞춰 설계되어 있어 org.md 기본값(트렁크 기반, `main`, 스쿼시 병합)이 가장 잘 맞는다고 판단했다. 리뷰어가 없으므로 PR 필수는 부담이라고 보았다.
- **걷는 뼈대**: 범위 파일이 `skeleton: on`이고, 범위 정의서의 만드는 순서(데모 데이터 → 수집)가 자연스러운 첫 조각을 제공한다.
- **테스트**: 확정된 방식이 없어 org.md 기본값 test-after를 제안했다. `mvp` 범위라 80% 줄 커버리지와 병합 전 CI가 기본으로 붙는다.
- **배포**: 첫 버전이 로컬 실행이고 운영 단계가 모두 SKIP이라 org.md의 스테이징·운영 배포 기본값은 적용할 환경이 없다. Construction의 `ci-pipeline` 단계는 실행되므로 CI는 필요하고, 원격이 GitHub라 GitHub Actions가 자연스러운 후보다.
- **코드 스타일**: 언어·프레임워크가 아직 정해지지 않아(state의 Languages/Frameworks = Unknown) 원칙만 제안했다.
- **강제 규칙**: 인터뷰 전에는 요청자가 직접 말한 강제 제약이 없었다.

## 3. 인터뷰 결정

| 질문 | 결정 | 반영 위치 |
|------|------|-----------|
| Q1 병합 방식 | A — 작업 단위마다 짧은 브랜치, 스쿼시로 커밋 하나, `main`에 병합. PR 필요 없음(1인 작업) | `team-practices.md` Way of Working |
| Q2 GitHub 푸시 시점 | A — 작업 단위를 병합할 때마다 `origin`에 푸시 | Way of Working |
| Q3 얇은 끝-끝 조각 | A — 켬. 첫 조각 = 데모 데이터 → 수집 → 조직·프로젝트·스페이스(팀)·인텐트 목록 화면 하나, 문서화된 명령 한 번으로 로컬 실행. 계층은 조직 → 프로젝트(AI-DLC 워크스페이스) → 스페이스(팀) → 인텐트 | Walking Skeleton |
| Q4 테스트 시점 | A — 구현 뒤 같은 작업 단위 안에서 작성 → `- **Methodology**: test-after` | Testing Posture |
| Q5 테스트 기준 | A — 줄 커버리지 80% 이상 + 병합 전 로컬 검사 + 푸시 시 GitHub Actions에서 같은 검사 재실행 | Testing Posture |
| Q6 "배포" 기준 | A — `main` 최신 상태를 문서화된 명령 한 번으로 로컬 실행 + 시연용 태그(예: `v0.1.0`). 스테이징·운영 승격은 사내 AWS 웹앱 전환(다음 인텐트) 때 다시 정함 | Deployment |
| Q7 접속 범위 | A — `127.0.0.1`에만 바인딩 | Deployment |
| Q8 언어·도구 | A — 기술 스택은 이후 단계에서 결정, 그 언어의 표준 포매터·린터 + 설정 파일 커밋, GitHub Actions에서 검사(실패 시 병합 차단) | Code Style |
| Q9 주석·이름 언어 | A — 코드 주석·식별자는 영어, 기획·설계 문서는 한국어 | Code Style |
| Q10 강제 규칙 | A — "실제 사내 데이터는 절대 저장소에 커밋하지 않는다" | `discovered-rules.md` Forbidden (`NEVER ...`). Mandated는 `None.` |

- 종합 요약 확인: "Looks correct".
- 인터뷰 전 초안과 결정이 어긋난 항목은 없다. 초안의 "조직 → 스페이스 → 인텐트" 첫 조각은 Q3에 따라 "조직 → 프로젝트 → 스페이스(팀) → 인텐트"로 고쳤다.
- 제약 C-R3(비밀 값은 코드 밖)은 이미 Construction 단계 규칙에 있어 강제 규칙으로 중복 기록하지 않았다. Q10 규칙은 그와 별개로 "실제 사내 데이터" 전체를 대상으로 한다.

## 4. 남은 불확실성

- 기술 스택이 정해지지 않아 테스트·커버리지·포맷·린트 도구는 이름까지 정할 수 없다. 이후 단계에서 정해지면 그 설정 파일이 기준이 된다.
- 화면 코드처럼 줄 커버리지 측정이 어려운 부분을 80% 기준에 어떻게 포함할지는 기술 스택이 정해진 뒤 구체화가 필요할 수 있다(기준 자체는 낮추지 않는다).
- "문서화된 실행 명령 한 번"의 구체적 형태(예: 패키지 스크립트, Make 대상)는 기술 스택 결정 뒤 정해진다.
- 실제 사내 데이터가 실수로 커밋되지 않도록 하는 기계적 장치(예: `.gitignore`의 실제 데이터 경로, 비밀 검사 도구)는 아직 정하지 않았다. CI 파이프라인 단계에서 다룰 후보다.
- 사내 AWS 웹앱 전환 시의 배포 방식(스테이징·운영 승인 등)은 다음 인텐트에서 다시 정한다.
