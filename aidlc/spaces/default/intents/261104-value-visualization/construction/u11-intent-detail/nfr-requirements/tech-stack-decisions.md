# 기술 선택과 품질 기준 — U11 인텐트 상세 재구성

> 입력: `construction/u11-intent-detail/functional-design/`, `inception/requirements-analysis/requirements.md`(NFR3, NFR8, NFR9, NFR10), `aidlc/spaces/default/codekb/aidlc-atlas/technology-stack.md`, `construction/u10-visual-kit/`(VisualKit·time-rules 공개 문), team.md Testing Posture(axe 모든 등급, 기대값 변경 규칙).
>
> 묻지 않은 이유: 수치는 요구사항·팀 방식에 있고, 기술은 지금 것을 그대로 쓴다.

## 기술 선택

| 영역 | 선택 | 이유 |
|---|---|---|
| 탭 | Cloudscape `Tabs`(고른 탭만 그림) | 시안, 키보드 기본 지원, 숨은 내용이 DOM에 없음(시연 강조 안전) |
| 주소 | 앱 틀 라우터에 `replaceLocation` 더함(기존 구독 방식) | `history.replaceState`만으로는 화면이 다시 그려지지 않음 |
| 간트·그래프·미니맵 | 직접 SVG(React), 색은 VisualKit 변수 | 지난 U4 그래프 방식, 새 의존 없음 |
| 묶음·범위·간트 줄 | 순수 함수(`graph/cluster.ts`, `graph/viewport.ts`, `timeline/gantt-rows.ts`) | node 시험·성능 시험이 쉬움(ADR-007) |
| 피드 보기 | Cloudscape `SegmentedControl` | 시안 FeedFilter |
| 시험 | Vitest(web jsdom: 화면, server node: 순수 함수·성능), Playwright + axe 공용 도우미 | 지금 도구 |

## 품질 기준

| ID | 기준 | 확인 방법 |
|---|---|---|
| NFR3.11 | axe 모든 등급 0건, 라이트·다크: U11에서 보이는 탭 넷(summary·timeline·decisions·outputs) 각각 — trace 탭은 그 자리를 채우는 U9가 생긴 뒤 U9에서 검사(U11에서는 탭 목록에 없고 `?tab=trace`가 기본값으로 떨어지는지만 확인), 간트 툴팁 열림, 단위 줄 펼침, 그래프 확대 상태, 점 상세 열림, 피드 "전체 보기", 결정 0개·실행 0개(시안 접근성 점검표의 상태 목록) | 끝-끝 axe(공용 도우미) |
| NFR3.12 | 키보드만으로: 탭 넷 바꾸기, 간트 막대 이동·툴팁·단계 고르기, 단위 줄 펼침, 그래프 확대·이동·묶음 확대·점 상세·닫기, 미니맵 손잡이 | 끝-끝 키보드 시나리오 |
| NFR3.13 | 이름·역할·값: 간트 막대 listitem + 이름, 펼침 버튼 aria-expanded, 그래프 점·묶음 button + 이름, 미니맵 slider 이름·값, 범위 바뀜 LiveRegion | 화면 시험 |
| NFR3.14 | 색만으로 뜻 없음: 페이즈 칩 + 이름, 대기 빗금 + 범례 글자, 진행 중 화살표 + 글자, 묶음 원 + 개수 글자 | 화면 시험 |
| NFR8.11 | 시각 글자는 앱 언어(VisualKit formatDateTime), 새 문구는 ko·en 모두 | 문구 키 검사, 화면 시험 en |
| NFR9.11 | 줄 커버리지 전체 80%(Build and Test가 전체로 확인). 새 순수 함수 파일 셋(`src/web/u4-decisions-time/graph/cluster.ts`, `graph/viewport.ts`, `timeline/gantt-rows.ts`)은 `vitest.config.ts` 경로별 기준에 95%로 더하고 소유자는 [u4-decisions-time, u11-intent-detail] — 성능 목표가 달린 핵심 순수 계산이라 U10 time-rules와 같은 방식 | `npm run verify` 커버리지, U11 범위 실행 |
| NFR9.12 | 시험 설정: `vitest.config.ts` server·web 프로젝트 include에 `tests/u11-intent-detail/server/**/*.test.ts`·`tests/u11-intent-detail/web/**/*.test.tsx`를 코드 생성 첫 단계에서 더한다(빠지면 새 시험이 조용히 안 돎). U10의 설정 시험에 u11 include·소유자 확인 줄을 더함 | 설정 시험 |
| NFR10.12 | 새 실행 의존 0개 | `package.json` 무변경 |
