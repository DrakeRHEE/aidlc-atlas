# 디자인 시스템 대응 — Cloudscape

> 입력: `ideation/rough-mockups/wireframes.md`, `inception/user-stories/stories.md`, `inception/requirements-analysis/requirements.md`, `mockups.md`, 이 단계의 `refined-mockups-questions.md`(Q2: Cloudscape 대응, Q3: 라이트·다크).
>
> 구현은 이 대응을 따른다는 전제다(Q2). 컴포넌트 이름은 Cloudscape 공개 문서의 영어 이름을 그대로 쓴다.

## 1. 전체 틀

| 화면 요소 | Cloudscape 컴포넌트 | 메모 |
|-----------|---------------------|------|
| 전체 배치 | `AppLayout` | 왼쪽 메뉴, 본문, 오른쪽 분할 패널(시연 가이드), 알림 영역 |
| 상단 막대 | `TopNavigation` | 검색, 언어, 테마, 데이터 모드, 다시 읽기, 시연 시작 |
| 왼쪽 메뉴 | `SideNavigation` | 메뉴 9개, 현재 화면 강조 |
| 경로 표시 | `BreadcrumbGroup` | 조직 > 프로젝트 > 팀 > 인텐트 |
| 화면 머리말 | `ContentLayout` + `Header` | h1, 보조 설명, 오른쪽 버튼 |
| 알림 | `Flashbar` / `Alert` | 일부 실패, 자동 읽기 실패, 읽지 못한 기록 |

## 2. 공통 컴포넌트

| 화면 요소 | Cloudscape 컴포넌트 |
|-----------|---------------------|
| 요약 카드 | `Container` 안의 `KeyValuePairs` 또는 `ColumnLayout` + `Box` |
| 목록 표 | `Table` + `Pagination` + `CollectionPreferences` |
| 필터 | `PropertyFilter` (인텐트 목록, 의사결정 찾기), `TextFilter`(단순 목록) |
| 상태 표시 | `StatusIndicator` (success, in-progress, pending, error, stopped, info) |
| 배지 | `Badge` (플랜, "프로젝트", "미분류", "AI-DLC 2.11.2 · Claude Code") |
| 버전 출처 안내 | `Popover` (버전 표식 파일 경로, "추정" 이유) |
| 탭 | `Tabs` |
| 펼침 | `ExpandableSection` (이벤트 피드 항목, 표로 보기) |
| 버튼 | `Button`, `ButtonDropdown`(내보내기) |
| 폼 | `Form`, `FormField`, `Input`, `Select`, `Checkbox`, `Multiselect` |
| 확인 대화상자 | `Modal` (카탈로그 삭제) |
| 팝오버 | `Popover` (확인 불가 이유, UTC 원본 시각) |
| 빈 상태 | `Box` (textAlign center) + 글 + `Button` |
| 읽는 중 | 컴포넌트의 loading 속성(`Table` loading 등), 뼈대는 `Box` 회색 블록 |
| 검색 | `Autosuggest` (상단 검색) |
| 스위치 | `Toggle` (데이터 모드), `SegmentedControl` (언어 KO/EN, 테마 라이트/다크) |
| 막대 그래프 | `BarChart` (비용 비중) |
| 링크 | `Link` |

## 3. 화면별 대응

| 화면 | 주요 컴포넌트 |
|------|---------------|
| S1 대시보드 | `ContentLayout`, `ColumnLayout`(카드 4열), `Table`(조직), `Table`(최근 의사결정) |
| 시연 가이드 | `AppLayout` splitPanel + `SplitPanel`, `Button`(이전/다음/닫기) |
| S2 조직 탐색기 | 트리(아래 4절), `Container`, `Table` |
| S2-p 프로젝트 상세 | `Header`, `ColumnLayout`, `Tabs`, `Table` |
| S3 팀 상세 | `Header`, `ColumnLayout`, `Tabs`, `Table` |
| S4 인텐트 목록 | `PropertyFilter`, `Table`, `Pagination` |
| S5 인텐트 상세 | `Header`, 단계 칩(아래 4절), 의사결정 그래프(아래 4절), `Table`(산출물), `ExpandableSection`(피드) |
| S6 의사결정 찾기 | `Autosuggest` 또는 `Input`, `PropertyFilter`, `Table` |
| S7 비용 | `Alert`(info), `SegmentedControl`(기간), `BarChart`, `Table` |
| S8 플러그인 | `Tabs`, `Table`(카탈로그), `Form` in `SplitPanel` 또는 `Modal`, `Table`(적용 현황 + `StatusIndicator`) |
| S9 사내 문서 | `Table`, `Select`(스페이스) |
| S10 설정 | `Container` 섹션들, `Form`, `Table`(매핑표), `Select` |

## 4. Cloudscape에 없는 부분 (직접 만듦)

| 요소 | 방식 | 규칙 |
|------|------|------|
| S5-a 의사결정 그래프 | SVG로 직접 그림 | Cloudscape 디자인 토큰(색·글꼴·간격)만 사용, 키보드 포커스 표시는 Cloudscape 포커스 스타일과 같게 |
| 단계 타임라인 칩 | `Box`·`StatusIndicator` 조합 | 가로 스크롤 허용, 칩마다 버튼 역할 |
| S2 트리 | Cloudscape의 트리 컴포넌트가 맞으면 사용, 아니면 `ExpandableSection` 중첩 | 화살표 키 이동 규칙은 `interaction-spec.md` |
| 강조 테두리(시연) | 화면 위 겹침 테두리 | 주황, 두께 3px, 움직임 없음(움직임 줄이기 설정 존중) |

## 5. 테마 (Q3)

- 라이트/다크는 Cloudscape의 테마 모드 전환 기능으로 바꾼다. 상단 `SegmentedControl`에서 고르고, 고른 값은 앱 전용 데이터 폴더에 저장한다.
- 직접 만든 그래프·칩은 두 테마용 색 세트를 따로 둔다. 레인 색 6개와 회색(AI), 연회색(미확인)은 두 테마에서 모두 배경 대비 3:1 이상.

## 6. 언어 (US1.7)

- 화면 문구는 한국어/영어 메시지 묶음으로 관리하고, Cloudscape 내장 문구(페이지 이동, 필터 등)도 같은 언어로 맞춘다. 기록에서 온 원문은 번역하지 않는다.

## Assumptions & Open Questions

- [assumption] Cloudscape는 데스크톱 브라우저에서의 화면 낭독기·키보드 지원을 기본 제공한다고 보고, 직접 만든 요소만 따로 점검한다(`accessibility-checklist.md`).
