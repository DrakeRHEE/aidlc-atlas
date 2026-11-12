# 바깥 의존 지도 — 상황 브리핑과 화면 스타일 규격

> 입력: `bolt-plan.md`, `inception/domain-design/components.md`(외부 의존 표), `inception/contract-design/contract-summary.md`(C53·C54), `inception/requirements-analysis/requirements.md`(NFR7·NFR10·NFR12), `inception/practices-discovery/team-practices.md`(AWS 프로필 Q4 B, 실제 호출 Q3 B, CI·태그).
>
> **Bolt**는 작업 단위 하나를 설계부터 코드 생성까지 한 번 통과시켜 돌아가는 결과로 끝내는 전달 조각이다. 바깥 팀에 넘겨받을 일은 없다(1인 개발, 이 저장소와 로컬). 아래는 이 저장소 밖에서 오는 것과, 그것이 늦을 때의 대응이다.

| 의존 | 주인 | 걸리는 Bolt | 준비에 드는 시간 | 늦으면 |
|---|---|---|---|---|
| npm 레지스트리 — Bedrock 클라이언트 후보 둘(`@anthropic-ai/bedrock-sdk`, `@aws-sdk/client-bedrock-runtime`)의 설치·크기·audit 실측 | npm(공개) | 6(NFR Design 실측 포함) | 몇 분 | 실측을 미루고 Bolt 6만 멈춘다. 다른 Bolt는 가짜 클라이언트로 계속된다 |
| 전용 최소 권한 AWS 프로필(`bedrock:InvokeModel`만, 지정 모델·추론 프로필 ARN) | 요청자(본인 AWS 계정) | Build and Test(실제 호출 1회) | 수십 분(IAM 정책·자격 증명 만들기) | 실제 호출 확인을 미룬다. 관리자 권한 기본 프로필로 대신 부르지 않는다(팀 관행 Q4 B) |
| Bedrock 모델 접근(Claude Opus 5.5, `global.anthropic.claude-opus-5-5` 추론 프로필) | 요청자 계정의 Bedrock | Build and Test | 계정 설정에 따라 다름 | 설정의 모델을 접근 가능한 다른 Claude 모델로 바꿔 확인하고 기록에 남긴다(NFR10 — 모델은 설정에서 바꿀 수 있음) |
| 회사 데이터 바깥 전송 확인 | 요청자 | Build and Test | — | 요구사항 Q4에서 요청자가 이미 허락했다("그냥 실제 호출 해 상관없어. 이거 프로덕션 소프트웨어 아니야."). 허락 범위는 그 1회와 그때 고른 가명 사실 묶음뿐이다 |
| 모델 단가 원천(추정 비용) | AWS 공개 가격 | 6 | 몇 분 | NFR Design이 원천을 정한다. 단가를 모르면 화면은 "모름"이다(AC3.5.4) |
| GitHub(`origin`, `DrakeRHEE/aidlc-atlas`)과 GitHub Actions | GitHub | 모든 Bolt(푸시 뒤 CI), 인텐트 끝(`v0.5.0` 태그) | 실행 한 번 수 분 | CI가 느리거나 실패하면 다음 Bolt 전에 고친다(fix-forward). 태그는 CI가 통과한 커밋에만 붙인다 |

- CI에는 AWS 자격 증명을 두지 않는다. 자동 시험과 CI는 바깥 모델을 부르지 않는다(팀 관행 Q5 A).
- Bedrock 호출 확인 기록에는 모델 ID·리전·토큰 수·추정 비용·결과 코드·버린 문장 수만 남긴다. 응답 원문·사실 묶음·자격 증명은 저장소에 넣지 않는다(project.md Forbidden).
