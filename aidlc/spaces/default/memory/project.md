# Project-Level Rules

> Project-specific specialisation and corrections. Loaded after `org.md` and
> `team.md` as strict-additive guidance; contradictions with broader policy
> are rejected. Populated by practices-discovery and the self-learning loop.
>
> Use sparingly: most teams don't need a project layer. Reach for it
> only when this specific project needs stable, durable guidance beyond the
> team practice (for example, package-specific release checks or an additional
> regression suite for a legacy component).

## Way of Working

<!-- Project-specific specialisation. Example: -->
<!-- This monorepo requires package-scoped branch names and a package owner -->
<!-- review in addition to the team's normal merge policy. -->

## Walking Skeleton

<!-- Project-specific specialisation. Example: -->
<!-- The walking skeleton must exercise the legacy service adapter as well -->
<!-- as the new service boundary. -->

## Testing Posture

<!-- Project-specific specialisation. -->

## Guard Policy

<!-- Project-specific. Mode: strict, relaxed, or off. Strict here holds for every intent, whatever one person asks in chat; relaxed or off here applies to every intent whose policy came from its scope, unless the person sets another; changing this line changes it. A section under the retired Change Control heading, written by an earlier release, is still read. -->

## Deployment

<!-- Project-specific specialisation. -->

## Code Style

<!-- Project-specific specialisation. -->

## Tech Stack

<!-- Technology choices locked for this project. -->

## Decided

<!-- Decisions made in earlier stages that should not be re-asked. -->
<!-- Format: DECIDED: [decision] (Stage [slug], [date]) -->

## Scope Overrides

<!-- Custom scope rules for this project. -->

## Forbidden

<!-- Populated by practices-discovery affirmation gate. -->
<!-- Format: NEVER [behavior] (affirmed [date]) -->
<!-- Example: NEVER throw exceptions across service layer boundaries (affirmed 2026-05-17) -->

- NEVER 실제 사내(회사) 데이터는 절대 저장소에 커밋하지 않는다. 테스트·시연·예시 데이터를 포함해 저장소에 들어가는 데이터는 데모 데이터만 쓴다. (Q10) (affirmed 2026-10-31)

- NEVER 기록 원문(질문·답변·문서 본문)을 바깥 모델에 보내지 않는다. 바깥 모델에는 서버가 기존 값으로 만든 사실 묶음만 보낸다. (Q6 B) (affirmed 2026-11-12)

- NEVER 기록 원문이나 모델 응답 원문을 로그에 쓰지 않는다. 바깥 모델 호출의 로그에는 토큰 수·비용·결과 코드만 남긴다. (Q6 B) (affirmed 2026-11-12)

## Mandated

<!-- Populated by practices-discovery affirmation gate. -->
<!-- Format: ALWAYS [behavior] (affirmed [date]) -->
<!-- Example: ALWAYS use Result<T,E> for fallible operations in service layer (affirmed 2026-05-17) -->

None. (affirmed 2026-10-31)

## Corrections

<!-- Project-specific corrections from human feedback. -->
<!-- Format: NEVER/ALWAYS [behavior] (learned [date]) -->
- 선택지를 제시할 때 추천하는 이유를 자세히 적는다 — 어떤 제약·선례·트레이드오프 때문에 그 안을 추천하는지 한두 문장으로 함께 보인다 (요청자 지시, domain-design Q1) (learned 2026-11-09) <!-- cid:261109-value-metrics:domain-design:e8a8f6b6630c2fba673247c93869924cd8eed26e22f19892384f1dcf44c77693 -->
