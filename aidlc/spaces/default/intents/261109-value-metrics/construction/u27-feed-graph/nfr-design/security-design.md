# 보안 설계 — u27-feed-graph

> 입력: `construction/u27-feed-graph/nfr-requirements/security-requirements.md`(NFR2.271·NFR3.271·NFR4.271·NFR7.271·NFR8.271·NFR9.271·NFR10.271·NFR11.271), `construction/u27-feed-graph/functional-design/{rules,frontend-components}.md`(BR252·253).

## 공격 표면 (NFR2.271)

- 새 경로·쓰기·입력 표면 없음. 기록에서 온 글자(단계명·질문·답변)는 접힘 줄·툴팁에서도 React 글자 자식으로만 — 새 `dangerouslySetInnerHTML` 없음.

## 접근성 구조 (NFR3.271)

- 라벨 레이어: role=group(aria-label 안내 ko·en) + 경계마다 **role="button" 계열 히트 영역**(기존 그래프 마크 선례 — DecisionGraph의 마크가 쓰는 방식 그대로) + roving tabindex. 기존 경계 `<g role="img">`·`<title>` 은퇴.
- 묶음 토글: button + aria-expanded.
- **getBBox 교차 검사 설계**: e2e에서 겹침이 실제로 생기는 데이터(결정 많은 데모 인텐트 또는 fixture — 코드 계획이 지정)와 고정 화면 폭(1280px)으로, 먼저 숨은 라벨 ≥1·보이는 라벨 ≥2를 단언한 뒤, 첫 화면과 확대 후 × ko·en 각각 보이는 라벨 getBBox 교차 0건을 단언한다. 여유 간격 값은 GitHub Actions Linux 글꼴에서도 0건이 나오게 잡는다(fcf8c1f 선례 — CI에서 깨지면 한도를 올리지 않고 여유 간격·측정을 손본다).
- axe 등급 무관 0건, 라이트·다크.

## 품질 게이트 (NFR9.271·NFR10.271·NFR7.271)

- PATH_TARGETS: `src/web/u4-decisions-time/feed/feed-groups.ts`·`src/web/u4-decisions-time/graph/label-visibility.ts`를 **기존 형식 그대로**(`['<경로>', ['u27-feed-graph']]` — `pathTargets()`가 일괄 95% 기준을 줌) 등재하고, **100%는 code-summary의 실측 커버리지로 확인**한다(설계 검토 R-01로 확정 — U22·U23 신설 순수 파일 선례와 동일: 기준 95%, 측정 100%. 튜플 형식·`pathTargets()` 변경은 이 단위 범위 밖). 설정 시험 기대값(경로 수) 갱신은 단언 수 유지 + 이유 기록.
- **getBBox 선단언 범위(설계 검토 R-03)**: 숨은 라벨 ≥1은 **첫 화면에서만**, 보이는 라벨 ≥2는 **두 상태(첫 화면·확대 후) 모두** 단언한다 — 확대 후엔 숨은 라벨이 0개일 수 있다. 시험 데이터 후보는 `tests/u11-intent-detail/fixtures/big-intent.ts`(15단계 — `graph-zoom.spec.ts`가 임시 작업 공간 방식으로 쓰는 선례): 코드 계획이 확인만 한다.
- 진입 묶음: U27 몫 **+1,500B(gzip) 이하** — verify 실측을 code-summary에 기록. 넘치면 라벨 툴팁 계층만 지연 로드로 떼고 check-bundle 진입 정적 경로 목록에서 확인.
- 기존 시험 이동: `graph-a11y.test.tsx`의 `u4-graph-boundary` 기대값 등은 새 구조 확인으로 옮기고 단언 수 유지. 시연 가이드의 피드·그래프 장면 동작 유지(e2e).

## Assumptions & Open Questions

- 없음.
