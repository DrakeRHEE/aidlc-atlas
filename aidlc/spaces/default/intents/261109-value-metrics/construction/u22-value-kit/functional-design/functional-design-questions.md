# 기능 설계 질문 — u22-value-kit

> 입력: `inception/units-generation/unit-of-work.md`(U22)·`unit-of-work-story-map.md`(US5.1·US5.2·US10.1~10.3), `inception/user-stories/stories.md`(AC5.1.x·AC5.2.x·AC10.x), `inception/requirements-analysis/requirements.md`(FR5·FR10), `inception/domain-design/components.md`(visual-kit 변경), `inception/contract-design/contract-summary.md`(C43 — 칩 props·형식 함수·CSS 변수), `inception/refined-mockups/mockups.md` 0.1~0.3절·`interaction-spec.md`.
>
> Construction 단계의 질문은 앞 단계가 안 덮은 공백이 있을 때만 만든다.

## Questions

없음. 이 단위의 결정은 전부 앞 단계가 확정했다 — 칩 규격·상태·색 기준(목업 Q8 A, 계약 C43의 Delta 수신형·중립 폴백), 빈 상태 규격과 ✓ 톤(FR10.1), 형식 함수 2종의 적용 범위(검토로 확정: 센트 생략은 히어로·리드만, 일 병기는 리드·상세 지렛대만), 델타 CSS 변수 3종 이름. 남는 세부(금액 버림/반올림, 일 병기 소수 자리)는 과장 방지 원칙(FR3.2a)과 기존 표기 관례에서 바로 따라 나와 rules.md에 결정 근거와 함께 적는다.

## Assumptions & Open Questions

- [assumption] 금액 센트 생략은 **버림**(내림)으로 한다 — 가치 주장을 부풀리지 않는 쪽(FR3.2a의 과장 방지 원칙). 예: $2,976.16 → "$2,976".
- [assumption] 일 병기는 24시간=1일, 소수 1자리 반올림 — 가치 자료의 예시("561h (23.4일)" = 561÷24=23.375→23.4)와 일치.
