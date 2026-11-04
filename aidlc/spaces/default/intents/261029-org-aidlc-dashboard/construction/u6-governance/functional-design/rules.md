# 업무 규칙 — U6 거버넌스

> 입력: `entities.md`, `inception/contract-design/contract-summary.md`(C7, C9, C10, C11, C13, C14), `inception/domain-design/decisions.md`(ADR-004, ADR-007, ADR-008), `inception/requirements-analysis/requirements.md`(FR9, FR10, NFR3, NFR5), `inception/user-stories/stories.md`(US4.1~US4.3, US2.4의 플러그인 칸), `inception/refined-mockups/mockups.md`(S1, S2-p, S5, S8, S9, C19), U1~U5 `rules.md`(BR1~BR43, 그대로 유효), 이 단계의 `functional-design-questions.md`(Q1~Q4 모두 A). 아래 YAML이 기준이다. U6 규칙은 BR44~BR53을 쓴다.

```yaml
rules:
  # BR44 — 카탈로그 (GovernanceCatalog, FR9.1, US4.1)
  - id: BR44.1
    statement: 카탈로그 항목의 입력값을 검사한다
    category: validation
    applies_to: CatalogEntry
    trigger: 등록·수정 저장
    logic: "name은 앞뒤 공백을 지운 뒤 1~100자, tool 1~100자, description 500자 이하, docLink는 비우거나 http:·https: 주소(ASCII만, 500자 이하, 사용자 정보 없음), pluginIds 값마다 ASCII 인쇄 글자 100자 이하이고 공백이 없음, name·tool·description에 제어 글자 없음(description의 줄바꿈 \\n만 허용)(빈 글자는 없는 것으로 보고 저장하지 않음, 제공 안 함(false)인 하니스의 pluginIds도 저장은 함), harnessAvailability·pluginIds의 키는 알려진 하니스(claude, kiro, codex, cursor, opencode, copilot)만. name이 같은 카탈로그의 다른 항목과 NFKC·소문자로 같으면 겹침. 항목 수 500개 이하"
    violation: "400 INVALID_INPUT, details.fields[{ field, reason }](reason: required, too-long, not-http-url, has-credentials, not-ascii, control-char, unknown-harness, duplicate, too-many, contains-token). 화면은 그 칸 아래에 문구('이름을 입력하세요' 등)를 보이고 다른 입력값은 그대로 둔다 (AC4.1.2). 받은 값은 응답에 되풀이하지 않는다"
    source: FR9.1, AC4.1.2, C7
  - id: BR44.2
    statement: 카탈로그는 지금 데이터 모드의 구역에 저장한다
    category: policy
    applies_to: CatalogStore
    trigger: 읽기·저장
    logic: "실제 모드: catalog 구역(C10). 데모 모드: catalog-demo 구역(이 단계에서 C10에 더함, 소유 U6). 데모 구역이 없으면 저장소의 demo/plugin-catalog.json(읽기만, 지어낸 사내 도구와 example.com 주소)을 보이고 isDemoBase = true. 데모에서 처음 저장할 때 기본을 복사해 시작한다. [데모 기본값으로 되돌리기]는 데모 구역을 지운다(데모 모드에서만 보임). 데모에서 바꾼 것은 실제 모드에 나타나지 않는다 (Q2 A, U3 데모 매핑표와 같은 방식)"
    violation: "구역 파일이 깨졌으면 빈 카탈로그로 보고 ReadIssue를 하나 센다(앱은 뜸). 데모 카탈로그 파일이 깨졌으면 빈 카탈로그. 읽을 때도 항목마다 BR44.1로 다시 검사해 맞지 않는 항목은 빼고(손으로 고친 파일 대비) docLink는 http(s)가 아니면 비운다. 뺀 수는 meta.droppedEntries"
    source: FR9.1, NFR3, Q2 A
  - id: BR44.3
    statement: 저장은 구역 전체를 한 번에 바꾸고 동시 수정을 막는다
    category: constraint
    applies_to: CatalogStore
    trigger: 등록·수정·삭제
    logic: "요청에 baseUpdatedAt(화면이 마지막으로 읽은 구역 updatedAt, 처음이면 null)을 싣는다. 서버의 지금 값과 다르면 거절한다. 같으면 바뀐 항목 목록 전체를 U2 updateSection으로 한 번에 쓴다(임시 파일 → 바꿔 끼움). 읽기-비교-쓰기는 카탈로그 구역마다 프로세스 안 잠금 하나로 묶어 한 번에 하나씩 한다(같은 baseUpdatedAt으로 동시에 온 둘 중 뒤의 것은 409). 저장 뒤 다음 읽기·적용 현황 요청에 바로 반영된다(스냅샷을 다시 읽지 않음)"
    violation: "baseUpdatedAt이 다르면 409 CONFLICT, details.reason = stale-catalog(화면: '다른 곳에서 카탈로그가 바뀌었습니다. 다시 불러온 뒤 저장하세요'). 데모·실제 모드가 바뀌는 중이면 409, reason = mode-switching. 실제 모드에서 `DELETE /catalog?scope=demo-section`은 400, reason = not-demo-mode. 쓰기가 실패하면 이전 값이 남고 500"
    source: NFR3, C10
  - id: BR44.4
    statement: 삭제는 화면에서 확인을 거친 뒤에만 한다
    category: policy
    applies_to: CatalogEntry
    trigger: [삭제] 누르기
    logic: "확인 대화상자 '<name>를 삭제할까요? 적용 현황의 열도 사라집니다' + [취소] [삭제]. [삭제]를 눌러야 DELETE를 보낸다. [취소]·Esc는 아무것도 바꾸지 않고 포커스를 [삭제] 버튼으로 돌린다. 지운 항목의 열은 다음 적용 현황 응답에서 사라진다"
    violation: "없는 catalogId는 404 NOT_FOUND"
    source: AC4.1.3

  # BR45 — 맞추기 (Q1 A)
  - id: BR45.1
    statement: 카탈로그 항목과 설정의 플러그인을 ID로, 없으면 이름으로 맞춘다
    category: calculation
    applies_to: PluginCell
    trigger: 적용 상태를 정할 때 (항목 × 하니스)
    logic: "그 하니스의 pluginIds 값이 있으면(빈 글자 아님) 설정 항목 원문과 정확히 같은 것(대소문자 구별)만 맞는다(matchedBy = id). 없으면 설정 항목의 '@' 앞부분(없으면 전체)을 NFKC·소문자로 바꾼 값이 항목 name을 같은 방식으로 바꾼 값과 같으면 맞는다(matchedBy = name). 한 항목에 설정 항목 여럿이 맞으면 켜짐 > 설치됨·꺼짐 순으로 하나를 고르고 pluginKey는 사전순 첫 원문"
    violation: 해당 없음
    source: FR9.2, Q1 A

  # BR46 — 적용 상태 (FR9.2~FR9.4, ADR-004, R-05)
  - id: BR46.0
    statement: 한 프로젝트가 클론 여럿으로 읽히면 하니스마다 대표 클론 하나의 값을 쓴다
    category: calculation
    applies_to: PluginCell
    trigger: 적용 상태·버전을 정하기 전
    logic: "프로젝트(ADR-005 정규화 원격 주소)의 워크스페이스는 C11 listProjects()가 주는 sourceId 목록으로 스냅샷에서 찾는다. 하니스마다 그 하니스 폴더가 있는 워크스페이스 중 대표를 하나 고른다: (a) 로컬 출처(listProjects()가 sourceId와 함께 주는 출처 종류 kind = local 또는 demo) 먼저 — installedHere로 판정하지 않는다(설치 목록 파일이 없으면 로컬이어도 null이므로), (b) 같은 쪽 안에서는 sourceId 사전순 첫 것. 적용 상태·현재 버전·ReadIssue(그 대표의 sourceId와 filePath로 찾음)·installedHere는 대표의 값이다. 다른 클론의 enabledPlugins·disabledPlugins·stamp 값이 대표와 다르면 그 줄에 clonesDiffer = true를 붙이고 화면은 '출처마다 다름'을 덧붙인다(값은 대표의 것). 인텐트별 추정(BR49.1)은 그 인텐트가 읽힌 워크스페이스의 stampHistory를 쓴다. 시험 입력: 로컬·Git 두 클론의 enabledPlugins가 다름 → 로컬 값 + clonesDiffer, 설치 목록 파일이 없는 로컬 클론도 로컬로 먼저 고름"
    violation: 해당 없음
    source: ADR-005, FR9.2, 리뷰 1회차
  - id: BR46.1
    statement: 프로젝트 × 항목 × 하니스의 적용 상태를 커밋된 설정으로 정한다
    category: calculation
    applies_to: PluginCell
    trigger: GET /plugin-status
    logic: "프로젝트의 하니스마다(BR46.0의 대표 값) 한 줄. 순서대로 판정한다. (1) 하니스가 알려진 하니스이고 카탈로그 harnessAvailability[하니스]가 false → not-offered('— 제공 안 함', 판정할 수 없는 하니스여도 제공 안 함이 먼저). (2) BR46.2의 확인 불가 → unknown. (3) Claude Code: 맞는 설정 항목(BR45.1)이 enabledPlugins(true)에 있으면 enabled('● 켜짐'). (4) Claude Code: disabledPlugins(false로 적힌 것, BR52.1)에 있으면 installed-disabled('◐ 설치됨·꺼짐' = R-05의 '커밋된 설정에 선택됐지만 꺼짐'). (5) Claude Code: 그 밖 not-applied('○ 미적용'). 하니스 데이터의 plugins(selectedPlugins)는 AI-DLC 자신의 플러그인 선택이라 사내 카탈로그 판정에 쓰지 않는다"
    violation: 해당 없음
    source: FR9.2, AC4.2.1, AC4.2.2, ADR-004, R-05
  - id: BR46.2
    statement: 판정할 수 없으면 '확인 불가'와 이유를 보인다
    category: calculation
    applies_to: PluginCell
    trigger: BR46.1 (1)
    logic: "IF 프로젝트에 하니스 폴더가 하나도 없음 → 한 줄(harness = unknown), reason no-harness-folder('하니스 폴더가 없습니다'). ELSE IF 하니스 이름을 모름 → unknown-harness. ELSE IF Claude Code가 아닌 하니스 → harness-unsupported('이 하니스의 플러그인 설정은 아직 읽지 않습니다'). ELSE IF 대표 클론의 '<하니스 폴더>/settings.json'에 ReadIssue가 있음(JSON이 아니거나 enabledPlugins가 객체·배열이 아님, BR52.1) → settings-unreadable('설정 파일을 읽을 수 없습니다: .claude/settings.json'). 파일이 없는 것은 읽지 못한 것이 아니다(미적용)"
    violation: 해당 없음
    source: FR9.3, AC4.2.3, 리뷰 1회차
  - id: BR46.3
    statement: 이 컴퓨터 설치 여부는 로컬 출처에만 덧붙인다
    category: calculation
    applies_to: PluginCell
    trigger: BR46.1 뒤 (Claude Code 줄)
    logic: "대표 클론의 installedHere가 null이 아니면(로컬 출처) 설정 항목과 상관없이 그 설치 목록에서 BR45.1과 같은 규칙으로 따로 찾아 있으면 installedHere = true, 없으면 false. null이면(Git 호스팅 출처) null. 화면은 true면 '이 컴퓨터에 설치됨', false이고 state가 enabled면 '이 컴퓨터에는 설치 안 됨'을 덧붙인다(설치됐지만 미적용도 '이 컴퓨터에 설치됨'). 상태 값은 바꾸지 않는다. 시험 입력: 설치됨·미적용"
    violation: 해당 없음
    source: ADR-004, R-05
  - id: BR46.4
    statement: 앱은 플러그인을 설치하거나 설정을 바꾸지 않는다
    category: policy
    applies_to: PluginCell
    trigger: 늘
    logic: "적용 현황 화면과 API에는 설치·켜기·끄기·적용 버튼과 경로가 없다. /plugin-status는 GET만. U6 서버 코드는 워크스페이스 파일에 쓰지 않는다(쓰는 곳은 앱 데이터 폴더의 카탈로그 구역뿐)"
    violation: 해당 없음
    source: FR9.4, AC4.2.4, NFR5

  # BR47 — 적용 현황 화면 (US4.2, S8)
  - id: BR47.1
    statement: 적용 현황은 행 = 프로젝트, 열 = 카탈로그 항목인 표다
    category: policy
    applies_to: PluginCell
    trigger: /plugins?tab=status 열기
    logic: "행은 프로젝트(U3 이름, 같은 이름은 U3 구분 글자), 조직 이름순 → 프로젝트 이름순, 서버가 50행씩 쪽 나눔(page). 열은 카탈로그 항목(이름순). 칸에는 하니스마다 한 줄: 아이콘 + 상태 글자 + '(하니스 이름)'(예: '● 켜짐 (Claude Code)', '? 확인 불가 (Kiro)', '— 제공 안 함 (Kiro)'). 시험 입력: Kiro + 제공 true → 확인 불가, Kiro + 제공 false → 제공 안 함. 아이콘과 글자가 늘 함께 보인다(색만으로 구분하지 않음). '? 확인 불가' 줄은 누르면(키보드 Enter) 이유 글자가 펼쳐진다. 조직으로 거르기. 카탈로그가 비었으면 '카탈로그에 등록된 플러그인이 없습니다' + [카탈로그로]. 프로젝트가 없으면 U3 빈 상태 문구 (Q4 A)"
    violation: 해당 없음
    source: FR9.2, FR9.3, AC4.2.1~AC4.2.4, NFR7

  # BR48 — 현재 버전 (C19 Must, ADR-007)
  - id: BR48.1
    statement: 프로젝트 × 하니스의 현재 버전은 버전 표식 파일 값이다
    category: calculation
    applies_to: HarnessVersion
    trigger: GET /projects/{projectKey}/versions, 버전 분포
    logic: "BR46.0 대표 클론의 HarnessRecord.stamp.frameworkVersion. stamp가 null이면 frameworkVersion = null: 그 표식 파일에 ReadIssue가 있으면 stampUnreadable = true('버전 표식을 읽을 수 없습니다'), 아니면 '버전 정보 없음'. 하니스 폴더가 없는 프로젝트는 줄이 없다(분포 표에서는 '버전 정보 없음 · 하니스 모름' 줄에 셈)"
    violation: "없는 projectKey는 404"
    source: C19, ADR-007, mockups S2-p
  - id: BR48.2
    statement: 같은 하니스에서 가장 높은 버전보다 낮으면 '최신보다 낮음'을 표시한다
    category: calculation
    applies_to: HarnessVersion
    trigger: BR48.1 뒤
    logic: "버전 글자를 '.'로 나눠 앞에서부터 숫자로 비교한다(2.11.2 > 2.9.10). 조각 수가 다르면 모자란 조각을 0으로 본다(2.11 = 2.11.0). 앞자리 0은 숫자로 읽는다(2.011 = 2.11). 조각마다 9자리를 넘거나 숫자가 아닌 조각이 있는 버전(예: 2.12.0-beta)은 비교하지 않는다(isOlder = false). 지금 스냅샷의 모든 프로젝트에서 같은 하니스의 비교 가능한 버전 중 가장 높은 것이 newestVersion. 그보다 낮으면 isOlder = true, 화면은 '최신보다 낮음 (최신 2.11.2)' 글자 (Q3 A)"
    violation: 해당 없음
    source: C19, Q3 A
  - id: BR48.3
    statement: 버전 분포는 하니스 × 버전별 프로젝트 수다
    category: calculation
    applies_to: VersionGroup
    trigger: GET /versions/summary
    logic: "모든 프로젝트의 HarnessVersion을 (하니스, 버전)으로 묶어 프로젝트 수와 프로젝트 key를 낸다. 하니스 폴더가 없는 프로젝트는 (harness = unknown, 버전 null) 묶음에 하나로 센다. 하니스가 둘인 프로젝트는 각 하니스 묶음에 하나씩 센다(projectCount는 그 묶음 안 프로젝트 수). 정렬은 하니스 이름순 → 버전 높은 순 → '버전 정보 없음' 끝. 줄을 누르면 그 묶음의 프로젝트 목록(이름, 조직, 최신보다 낮음 표시)이 펼쳐진다"
    violation: 해당 없음
    source: C19, mockups S1

  # BR49 — 인텐트별 추정 버전 (C19 Should, ADR-007)
  - id: BR49.1
    statement: 인텐트의 버전은 표식 파일 이력으로 추정한다
    category: calculation
    applies_to: IntentVersionEstimate
    trigger: GET /intents/{intentKey}/version
    logic: "인텐트 프로젝트의 하니스마다: 시작 시각 = 인텐트 startedAt(없으면 감사 기록 첫 시각), 끝 시각 = 완료된 인텐트는 감사 기록 마지막 시각, 진행 중이면 지금. stampHistory를 committedAt 순으로 보고 versionAtStart = 시작 시각 이전(같음 포함) 마지막 값, versionAtEnd = 끝 시각 이전 마지막 값. 근거: 둘 다 이력에서 찾음 → history. 시작 이전 값은 없고 이후 값만 있음 → history-after-start(versionAtStart = null, '인텐트 시작 뒤에 처음 기록됨'). 이력이 없고 stamp만 있음 → current-only(둘 다 현재 값, '이력이 없어 현재 버전'). 둘 다 없음 → none('버전 정보 없음'). 시각을 모르거나 해석할 수 없으면(startedAt·감사 기록 모두 없음) current-only 또는 none. 끝 시각이 첫 이력보다 이르면 versionAtEnd도 null(history-after-start). 화면은 늘 '추정'을 붙이고 시작≠끝이면 '2.10.4 → 2.11.2'"
    violation: "없는 intentKey는 404"
    source: C19, ADR-007

  # BR50 — 사내 문서 (FR10, US4.3)
  - id: BR50.1
    statement: 사내 문서 목록은 스페이스의 문서 지식 카탈로그다
    category: calculation
    applies_to: ReferenceDocument
    trigger: GET /documents
    logic: "SpaceRecord.documents(삭제 표시 제외, U2가 읽은 그대로)를 ReferenceDocument로 바꾼다. linkedIntentUuids가 null이거나 빈 목록이면 scope = space, 아니면 intents. 각 UUID는 같은 스페이스 인텐트의 uuid(intents.json)로 찾아 { intentKey, label }로 바꾸고, 찾지 못한 수는 unresolvedLinks. 거르기: spaceKey(그 스페이스), intentKey(그 인텐트의 스페이스 문서 중 그 인텐트에 연결된 것 + 스페이스 전체 문서), 둘 다 없으면 전체. 정렬: 스페이스 이름순 → 제목순"
    violation: "spaceKey·intentKey가 없는 key면 404. 4096자 넘는 key는 400"
    source: FR10.1, AC4.3.1
  - id: BR50.2
    statement: 인텐트 상세에서는 연결된 문서와 스페이스 전체 문서를 나눠 보인다
    category: policy
    applies_to: ReferenceDocument
    trigger: 인텐트 상세의 intent.detail.documents 자리
    logic: "두 묶음: '이 인텐트에 연결된 문서'(scope = intents이고 연결에 이 인텐트가 있음), '스페이스 전체 문서'(scope = space). 묶음마다 제목·종류·마지막 동기화. 둘 다 비면 '이 스페이스에는 등록된 사내 문서가 없습니다'. 연결된 문서만 비면 '이 인텐트에 연결된 문서가 없습니다'"
    violation: 해당 없음
    source: FR10.2, AC4.3.2, AC4.3.3
  - id: BR50.3
    statement: 사내 문서 화면은 표와 스페이스 거르기다
    category: policy
    applies_to: ReferenceDocument
    trigger: /documents 열기
    logic: "열: 제목, 종류, 등록 스페이스(프로젝트 이름과 함께), 연결된 인텐트(이름 링크 → 인텐트 상세, 스페이스 전체면 '스페이스 전체', 찾지 못한 연결은 '찾지 못한 연결 n건'), 마지막 동기화(이 컴퓨터 시간대). 스페이스 거르기(주소 query 유지). 고른 스페이스에 문서가 없으면 '이 스페이스에는 등록된 사내 문서가 없습니다'. 문서 본문은 읽지도 보이지도 않는다(C14)"
    violation: 해당 없음
    source: FR10.1, FR10.3, AC4.3.1, AC4.3.3, mockups S9

  # BR51 — 다른 화면의 칸 (C13)
  - id: BR51.1
    statement: 프로젝트 상세의 플러그인 켜짐 수와 버전, 인텐트 상세의 문서와 버전을 채운다
    category: policy
    applies_to: PluginCell
    trigger: 해당 화면을 열 때
    logic: "project.summary.pluginsEnabled: '플러그인 켜짐 n/m' — m = 그 프로젝트의 하니스 중 하나라도 제공하는 카탈로그 항목 수, n = 그중 어느 하니스에서든 enabled인 항목 수. 카탈로그가 비면 '카탈로그 없음'과 [카탈로그로]. 판정할 수 있는 하니스(Claude Code)가 없는 프로젝트는 '플러그인 확인 불가'와 이유(BR46.2) — '0/0'을 보이지 않는다. 누르면 적용 현황(그 프로젝트로 거른 것). project.summary.versions: 하니스별 배지 '2.11.2 (Claude Code)' + 최신보다 낮음 글자. intent.detail.version: 머리말 옆 '버전 2.11.2 (추정)' 또는 '2.10.4 → 2.11.2 (추정)', 근거는 펼쳐 보기. intent.detail.documents: BR50.2. 불러오기에 실패하면 그 칸만 '불러오지 못함'"
    violation: 해당 없음
    source: C13, AC2.4.1, AC4.3.2, C19

  # BR52 — 기록 읽기 넓히기 (U2 파일, 더하기만)
  - id: BR52.1
    statement: 하니스 설정에서 false로 적힌 플러그인도 남긴다
    category: calculation
    applies_to: PluginCell
    trigger: U2가 하니스 설정을 읽을 때
    logic: "C9 HarnessRecord에 disabledPlugins(enabledPlugins 객체에서 값이 false인 키 목록)를 더한다. 목록 모양(배열)이면 빈 목록. enabledPlugins가 있는데 객체도 배열도 아니면 그 settings.json에 ReadIssue(unreadable-file)를 하나 더한다(BR46.2의 근거, Claude Code 도구와 같은 판단). 기존 enabledPlugins·selectedPlugins·installedHere는 그대로. 기록 형식 해석은 record-reader 안에만(U1 NFR11.1)"
    violation: 해당 없음
    source: FR9.2, R-05, C14

  # BR53 — 소유
  - id: BR53.1
    statement: 적용 상태·버전·문서 해석은 U6 서버 폴더에만 둔다
    category: policy
    applies_to: PluginCell
    trigger: 늘
    logic: "HarnessRecord의 플러그인·버전 필드와 SpaceRecord.documents의 뜻은 U6이 정한다(C9 해석 책임). 다른 단위(U7·U8)는 C7 API나 U6 입구 함수로만 받는다"
    violation: 해당 없음
    source: C9, C7
```

## 규칙 요약

| 묶음 | ID | 무엇 | 출처 |
|---|---|---|---|
| 카탈로그 | BR44.1~BR44.4 | 입력 검사, 모드별 구역(데모 기본 + 따로 저장), 한 번에 저장·동시 수정 막기, 확인 뒤 삭제 | FR9.1, AC4.1.1~AC4.1.3, Q2 |
| 맞추기 | BR45.1 | 하니스별 ID, 없으면 이름 | FR9.2, Q1 |
| 적용 상태 | BR46.0~BR46.4 | 대표 클론, 켜짐·설치됨·꺼짐·미적용·확인 불가·제공 안 함, 이유(Claude Code 밖은 아직 판정 안 함), 이 컴퓨터 설치 덧붙임, 읽기만 | FR9.2~FR9.4, ADR-004, R-05 |
| 적용 현황 화면 | BR47.1 | 프로젝트 × 항목 표, 칸 안에 하니스별 줄 | US4.2, Q4 |
| 버전 | BR48.1~BR48.3, BR49.1 | 현재 버전, 최신보다 낮음, 분포, 인텐트별 추정 | C19, ADR-007, Q3 |
| 사내 문서 | BR50.1~BR50.3 | 목록, 인텐트 상세 두 묶음, 화면 | FR10, US4.3 |
| 칸 | BR51.1 | 플러그인 켜짐 수, 버전, 문서 | C13, AC2.4.1 |
| 기록 읽기 | BR52.1 | false 플러그인 목록 | R-05, C14 |
| 소유 | BR53.1 | 해석은 U6만 | C9 |

U1~U5의 규칙(BR1~BR43)은 그대로 유효하다.

## Assumptions & Open Questions

- [assumption] Claude Code 밖 하니스(Kiro, Codex, Cursor, opencode, Copilot)의 프로젝트별 플러그인 설정 위치는 U2가 읽지 않으므로 그 하니스 줄은 '확인 불가 (이 하니스의 플러그인 설정은 아직 읽지 않습니다)'다(BR46.2). 그 위치를 더 읽는 것은 다음 인텐트 후보다.
