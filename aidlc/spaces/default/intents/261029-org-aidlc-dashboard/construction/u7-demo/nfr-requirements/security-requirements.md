# 보안 요구 — U7 시연

> 입력: `inception/requirements-analysis/requirements.md`(NFR2, NFR4, NFR5), `construction/u7-demo/functional-design/rules.md`(BR54.3, BR57.2, BR58.2), `inception/contract-design/contract-summary.md`(C8), U1~U6 `security-requirements.md`(그대로 유효).
>
> U7은 쓰기 API가 없다(`GET /demo/featured`만). 역할은 브라우저에만 둔다.

## 위협 모델 (U7이 더하는 것)

| 위협 | 경로 | 대응 |
|---|---|---|
| 샘플 파일에 실제 사내 이름·이메일·주소가 들어감 | `demo/**`(billing, demo-guide.json, 매핑표) | NFR4.5 |
| 샘플 모드에 섞인 이 저장소의 실제 기록(사람 이름)이 샘플로 오해됨 | 화면 | NFR2.37 |
| 장면 발표 메모·역할 이름·강조 이름 주입 | 시연 패널 | NFR2.38 |
| 역할로 권한이 바뀐다고 오해·우회 | 역할 선택 | NFR2.39 |
| 대표 대상 응답·로그에 인텐트 이름 | `/demo/featured` | NFR2.40 |
| U7이 기록을 바꿈 | 서버 | NFR5.9 |

## 요구

| ID | 요구 | 확인 방법 |
|---|---|---|
| NFR4.5 | `demo/**`의 새·바뀐 파일(billing 워크스페이스, demo-guide.json, 매핑표 줄)은 지어낸 값만: 이메일 example.com, URL은 `https://github.com/demo-*`, 사람 이름은 지어낸 이름. 확인: U1 demo-data 시험의 검사 범위(지금은 `demo/workspaces`만)를 `demo/` 아래 모든 파일(`demo-guide.json`, `people-mapping.json`, `plugin-catalog.json` 포함)로 넓히고(U1 시험 파일 수정, 확인을 더하기만), `people-mapping.json`의 사람 이름이 지어낸 이름 허용 목록 안인지도 본다 | 시험 |
| NFR2.37 | 샘플 모드이고 이 저장소가 출처에 포함되어 있을 때(ATLAS_DEMO_SELF가 off가 아님)만 상단 막대 아래에 '샘플 모드에는 이 앱 저장소의 실제 작업 기록(사람 이름 포함)도 함께 보입니다'를 늘 보이고, 그 프로젝트 상세 머리에 '이 앱의 실제 작업 기록' 배지를 붙인다(BR58.2). ATLAS_DEMO_SELF=off이면 안내 줄·배지가 없다 | 화면 시험(포함·제외 둘 다) + 끝-끝 시험 |
| NFR2.38 | 장면 글자·발표 메모는 코드 안 고정 문구(messages)이고, 강조 이름·대상 이름은 React 글자 자식으로만 그린다(`react/no-danger` 유지). 경로의 key는 `encodeURIComponent` | 화면 시험 |
| NFR2.39 | 역할은 서버로 보내지 않고 메뉴·API를 바꾸지 않는다(BR57.2). localStorage 값은 알려진 역할 id만 받는다 | 화면 시험: 역할별로 메뉴 항목 수 같음, 모르는 값 → 역할 없음 |
| NFR2.40 | `/demo/featured`는 key만 돌려주고(이름·제목 없음), demo-guide.json의 key는 입력으로 다룬다: 글자이고 4,096자 이하이며 지금 스냅샷에 실제로 있는 프로젝트·인텐트일 때만 돌려주고, 아니면 그 값을 null(대상 없음)로. 로그 규칙은 NFR6.62를 따른다 | 통합 시험(없는 key·긴 글자·글자 아님 → null) |
| NFR5.9 | U7 서버는 GET만 두고 파일에 쓰지 않는다. demo-guide.json은 읽기만 | 린트(`src/server/u7-demo/**` 쓰기 fs·`child_process`·네트워크 금지) + 시험 |

## Assumptions & Open Questions

None.
