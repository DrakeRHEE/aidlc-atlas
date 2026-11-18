# 기술 선택 — U42 u42-screens-lists-settings

> 입력: 이 단위 기능 설계, `aidlc/spaces/default/codekb/aidlc-atlas/technology-stack.md`, 팀 관행(새 폰트·아이콘·차트·CSS 라이브러리 금지, 값은 토큰 파일에서만, 정적 시험 허용 목록 추가는 요청자 승인)

## 1. 새 의존: 없음 (NFR7.421)

| 필요 | 쓰는 것 | 까닭 |
|---|---|---|
| 카드 묶음의 머리 | Cloudscape `Cards` `variant="full-page"` | 머리를 담은 바깥 상자가 없어진다(BR422.1) |
| 엷은 배지 | visual-kit `TintedBadge` | U38 배지 두 무게, 대비 시험이 이미 있음 |
| 표 안의 첫 화면 안내 | Cloudscape `Table` `filter` 자리 + `LazyEmptyState` | 표 머리와 줄 사이(BR424.1) |
| 입력란 폭 | 토큰 `--atlas-field-width` + visual-kit `FieldWidth` | Cloudscape 입력에는 폭 속성이 없다 |
| 트리 쪽 폭·구분선 | 토큰 `--atlas-explorer-tree-width`, 의미 색 구분선 토큰, 테두리 1px(허용 예외) | 새 값은 토큰 파일에만 |
| 저장 단추 자리 | Cloudscape `Form` actions | 오른쪽 아래(SG-37) |

## 2. 결정과 버린 대안

| 결정 | 버린 대안 | 까닭 |
|---|---|---|
| 폭 값을 rem 토큰으로(30rem·20rem) | px 값을 CSS에 직접 | 팀 관행(값은 토큰 파일에서만). rem이라 글자 크기 설정을 따른다 |
| `FieldWidth` 부품 하나로 감싸기 | 화면마다 class를 붙임 | 대상이 네 파일에 흩어져 있어 한 곳에서 같은 폭을 보장한다 |
| 통제 모듈이 부품 다섯을 내보냄 | 통제 부분을 설정 청크로 합침 | 설정 청크(3,742B / 4,096B)에 여유가 없다 |
