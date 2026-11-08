# 기능 설계 질문 — U16 플러그인 카탈로그·적용 현황

> 입력: `inception/units-generation/unit-of-work.md`(U16), `inception/user-stories/stories.md`(AC4.1.1~AC5.4.3, AC9.1.x, AC13.1.x), `inception/refined-mockups/mockups.md`(4절·5절), `inception/requirements-analysis/requirements.md`(FR4·FR5·FR9·FR13), `inception/contract-design/contract-summary.md`(C32·C33·C34), U15가 전달한 서버 데이터(`PluginFolderRecord`·하니스 플러그인 필드), 지금 코드 `src/server/u6-governance/`·`src/web/u6-governance/`.
>
> 묻지 않고 정해 두는 것(앞 단계에서 확정):
> - 판정 표(FR5.3 6줄 + 버전 축), 옛 값 대응(FR5.7), 유형 가르기(FR5.4), 칸 없음/해당 없음 구분, 탭 넷 구성, 배지 기호(●◐○?⚠ⓘ), 빈 상태 문구 — 전부 요구사항·시안·계약이 확정.
> - 상태 값 이름(공식 어휘): C33이 확정 — `composed-disabled`(합성됨·꺼짐) 추가, `not-applied`=미합성, `unknown`=확인 불가, AI-DLC 칸에 `installed-disabled` 없음.

## Question 1
같은 이름의 플러그인이 **두 폴더 이상**에 있을 때, 적용 현황의 "저작 버전"(버전 다름 판정 기준)은 무엇으로 할까요? (카탈로그 카드는 둘 다 보입니다 — 확정)

A. 저작 버전이 유일하지 않으므로 **"저작 버전 모름"으로 둔다**(버전 다름을 판정하지 않음). 안전하고, 어느 폴더가 기준인지 지어내지 않는다 (추천)
B. 등록 순서가 빠른 폴더의 버전을 기준으로 비교한다
C. 버전이 가장 높은 폴더를 기준으로 비교한다
X. Other (please specify)

[Answer]: A

## Question 2
`source-changed`(소스 변경됨 — 합성 도장의 `sourceHash`와 지금 폴더 내용이 다름) 판정을 넣을까요?

A. **넣지 않는다.** 해시 산출 방식이 공식 문서로 확정되지 않았고 폴더 전체 해시 재계산은 읽기 비용이 크다. 버전 비교("버전 다름")가 저작-합성 어긋남을 이미 보여 준다 (추천)
B. 넣는다(폴더 해시를 계산해 도장의 `sourceHash`와 비교, 다르면 표시)
X. Other (please specify)

[Answer]: A

## Assumptions & Open Questions

- [assumption] 요구사항의 "그 뒤 해당 인수 기준을 더한다"는 이 결정의 확인을 U16 시험·BR 규칙으로 고정하는 것으로 갈음한다(인셉션 문서는 승인 뒤라 고치지 않음).
