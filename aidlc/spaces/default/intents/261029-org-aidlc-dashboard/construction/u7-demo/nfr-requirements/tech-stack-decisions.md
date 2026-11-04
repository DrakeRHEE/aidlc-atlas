# 기술 스택 결정 — U7 시연

> 입력: U1 `tech-stack-decisions.md`(앱 전체 스택), U2~U6 `tech-stack-decisions.md`, `construction/u7-demo/functional-design/`(rules.md BR56, BR57, BR59), 이 단계의 다른 요구 문서.
>
> 앱 전체 스택은 그대로이고 **새 의존은 없다**. 정할 것이 기존 스택 안의 선택뿐이라 이 단계의 질문 파일은 두지 않았다.

| 영역 | 선택 | 이유 | 버린 대안 |
|---|---|---|---|
| 시연 패널 | Cloudscape `AppLayout`의 `splitPanel`(+ `SplitPanel` 구성 요소), U1 앱 틀에 등록 자리를 더함. 패널 열림 상태(`splitPanelOpen`)와 크기·위치(`splitPanelPreferences`)는 `ShellLayout`이 상태로 갖고 라우트 전환에도 유지한다(장면 이동 중 닫히지 않음) | 앱 틀이 이미 AppLayout이고 분할 패널을 기본 지원, 좁은 화면 처리도 기본 | 직접 만든 떠 있는 패널: 포커스·크기 조절·모바일 직접 다뤄야 함. Cloudscape `Drawer`: 도구 서랍 용도라 장면 탐색과 맞지 않음 |
| 강조 | CSS `outline`(레이아웃 안 바꿈) + `scrollIntoView` + `MutationObserver`로 최대 3초 기다림 | 다른 단위 화면을 고치지 않고 이미 있는 요소를 찾음 | 전용 투어 라이브러리(react-joyride 등): 새 의존, 위치 계산이 앱 레이아웃과 겹침 |
| 낭독 알림 | Cloudscape `LiveRegion` 하나(NFR7.16의 '강조됨: <이름>'·대상 없음 알림을 모두 여기로) | 접근성 기본 제공 | 직접 만든 aria-live: 같은 기능 |
| 역할 저장 | `window.localStorage`('atlas.role'), 쓸 수 없으면 메모리 | Q3 A, 서버 변경 없음 | 앱 설정(서버): Q3에서 버림 |
| 샘플 데이터 | 기존 생성기 `scripts/make-demo-audit.mjs`에 billing 인텐트를 더함(시드 고정) | U1·U2의 같은 방식, `demo:audit:check`가 지킴 | 손으로 쓴 감사 기록: 형식 실수, 검사 없음 |
| 대표 대상 계산 | U7 서버의 순수 함수 + U4·U5 입구 함수 | 경계 규칙 | — |

## 경계 규칙 (U1~U6에 더함)

- 장면 목록은 `src/web/u7-demo/scenes.ts`에만(NFR11.9). 대표 대상 계산은 `src/server/u7-demo/`.
- `src/server/u7-demo/**`: 쓰기 fs·`child_process`·네트워크 금지(NFR5.9). 다른 단위는 U7을 import하지 않는다(U7은 다른 단위를 쓰기만).
- 다른 단위 파일 변경(더하기만, rules.md BR60.1): U1 앱 틀 `registry.ts`·`ShellLayout.tsx`(분할 패널 자리), U3 `slots.tsx`·`ProjectDetailPage.tsx`(project.header.badges 자리), U1~U6 `messages.ts` 문구 값('샘플'), `scripts/make-demo-audit.mjs`, `demo/people-mapping.json`.

## Assumptions & Open Questions

None.
