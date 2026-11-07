# 참고 자료 — AI-DLC 플러그인이 기록에 남기는 모양 (실측)

> 작성: 2026-11-07. 다음 인텐트(플러그인 카탈로그·적용 현황)의 **입력 자료**다.
> 이 문서의 사실은 ①공식 문서 `aidlc-workflows/docs/reference/18-plugin-mechanism.md`와
> ②임시 프로젝트에 플러그인을 실제로 설치해 본 실측에서 나왔다. 실측 환경은 관찰 뒤 삭제했고,
> `aidlc-atlas`·`aidlc-plugin` 저장소는 변경하지 않았다.
>
> **이 문서를 읽는 단계에 주는 지시**: 아래 "확정 사실"은 다시 조사하지 말고 그대로 쓴다.
> "열린 질문"만 Functional Design에서 확인한다.

---

## 0. 한 줄 요약

지금 앱의 플러그인 판정(**커밋된 `.claude/settings.json`의 `enabledPlugins`**)은 **위치가 틀렸다.**
그 키는 보통 사용자 홈(`~/.claude/settings.json`)에 있고, 저장소에는 없다.
진짜 증거는 프로젝트에 **커밋되는** `.claude/tools/data/plugin-compose-<이름>.json`(+ 그래프·선택 파일)이다.

실측: `aidlc-atlas/.claude/settings.json`의 최상위 키는 `companyAnnouncements`, `permissions`,
`env`, `hooks` 뿐이고 `enabledPlugins`가 **없다**. 그래서 실제 모드 플러그인 화면이 항상 0개다.

---

## 1. 용어 — 세 가지 상태를 구분해야 한다

| 상태 | 뜻 | 어디서 아는가 | 커밋되나 |
|---|---|---|---|
| **설치됨 (installed)** | 하니스(Claude Code)가 플러그인을 내려받아 갖고 있음 | `~/.claude/plugins/installed_plugins.json` | ✗ 기기 전용 |
| **합성됨 (composed)** | 그 플러그인이 **이 프로젝트에** 끼워 넣어짐 | `.claude/tools/data/plugin-compose-<이름>.json` | **✓ 커밋됨** |
| **켜짐 (selected)** | 합성된 것 중 지금 쓰기로 고른 것 | `.claude/tools/data/harness.json`의 `plugins` 배열 | **✓ 커밋됨** |

**앱은 커밋된 기록만 읽으므로 "합성됨"과 "켜짐"만 판정할 수 있다.** "설치됨"은 그 사람 기기에서만
알 수 있어 앱의 판정 대상이 아니다. 이것이 이번 설계의 가장 중요한 경계다.

---

## 2. 플러그인 하나를 설치하면 프로젝트에 무엇이 생기는가 (실측)

`prd-doc`(단계 추가형)을 임시 프로젝트에 `aidlc engine plugin sync`로 합성한 결과,
저장소에 남는 변화는 정확히 아래 전부다.

### 새로 생기는 파일

| 경로 | 내용 |
|---|---|
| `.claude/tools/data/plugin-compose-prd-doc.json` | `{schemaVersion, name, version, sourceHash}` — **합성 도장** |
| `.claude/tools/data/plugin-owned-prd-doc.json` | `{schemaVersion, name, files:[{path, sha256}]}` — 이 플러그인이 소유한 파일 |
| `.claude/tools/data/plugin-files-prd-doc.json` | `{schema_version, plugin, knowledge:[]}` |
| `.claude/aidlc-common/stages/operation/prd-doc-generate.md` | 추가된 단계 본문 |
| `.claude/skills/prd-doc-generate/SKILL.md` | 그 단계의 실행기(runner) |

### 바뀌는 파일

| 경로 | 무엇이 바뀌나 |
|---|---|
| `.claude/tools/data/stage-graph.json` | 노드 33개 → **34개**. 새 노드에 `plugin: "prd-doc"` 필드 |
| `.claude/tools/data/scope-grid.json` | 그 단계가 속한 스코프 반영 |
| `.claude/skills/aidlc/tables.md` | 생성된 단계·스코프 표 갱신 |
| `.claude/tools/data/harness.json` | `plugins` 선택을 바꿀 때만 (`aidlc engine plugin select`) |

### 합성 도장 실측값

```json
{
  "schemaVersion": 1,
  "name": "prd-doc",
  "version": "0.1.0",
  "sourceHash": "sha256:dc7f22f7adfef5be21e1f93c1c3c6b5a0d48e105659b0bc4819a173f3094771d"
}
```

`sourceHash`는 합성 입력 경로를 정렬한 뒤 LF로 정규화한 바이트의 sha256이다
(`{{HARNESS_DIR}}` 치환 전, 호스트 래퍼와 생성 산출물은 제외). 그래서 **같은 버전인데 내용만
고친 경우도 잡아낸다.**

### stage-graph.json의 플러그인 노드 (실측)

```json
{
  "slug": "prd-doc-generate",
  "number": "4.8",
  "name": "PRD Document Generation",
  "plugin": "prd-doc",
  "phase": "operation",
  "lead_agent": "aidlc-product-agent",
  "produces": ["prd-doc-prd-document"],
  "scopes": ["enterprise", "feature", "mvp", "poc", "classic", "workshop"]
}
```

- `number`는 **표시용**이다. 저작 매니페스트의 `4.95`가 컴파일 때 `4.8`로 재부여됐다.
  **슬러그가 정체성이고 번호로 무언가를 판정하면 안 된다.**
- 이 노드 하나로 이름·페이즈·담당 에이전트·산출물·적용 스코프를 전부 읽을 수 있다.
  플러그인 저장소의 단계 md를 읽지 않아도 된다.

### 꺼면 어떻게 되나 (실측)

`aidlc engine plugin select aidlc`로 `prd-doc`을 껐을 때:

- `harness.json` → `"plugins": ["aidlc"]`
- `stage-graph.json` → 노드는 **그대로 34개로 남고** 그 노드에 `"enabled": false`가 붙는다

→ **"설치(합성)됐지만 꺼짐"을 커밋된 파일만으로 정확히 판정할 수 있다.**

### `plugins` 키가 없으면

`harness.json`에 `plugins` 키가 **아예 없으면 "합성된 전부가 켜짐"**이다.
(공식 문서 §5. 기존 설치를 깨지 않기 위한 기본값.) `aidlc-atlas`의 현재 상태가 이렇다.

---

## 3. 오버레이형 플러그인은 다르다 (중요 — 실측)

`design-handoff`는 새 단계를 넣지 않고 기존 핵심 단계 3개
(`rough-mockups`, `refined-mockups`, `code-generation`)를 **덧붙여 수정**하는 유형이다
(매니페스트 `aidlc.contributes.overlays`).

임시 프로젝트에 합성한 결과, 저장소에 남은 것은 **합성 도장 하나뿐**이었다:

- `plugin-compose-design-handoff.json` → 생김 (name/version/sourceHash)
- `plugin-owned-design-handoff.json` → `files: []` (빈 배열)
- `stage-graph.json` → 노드 수 변화 없음, `plugin` 필드 가진 노드 없음
- 대상 핵심 단계 md 파일 → 원본과 **바이트 동일**

→ **설계 결론: 두 유형을 다르게 다뤄야 한다.**

| 유형 | 판정할 수 있는 것 | 판정할 수 없는 것 |
|---|---|---|
| 단계 추가형 (`stages`) | 합성됨 · 켜짐/꺼짐 · 어떤 단계를 넣었나 · 실제로 돌았나 | — |
| 오버레이형 (`overlays`) | 합성됨 (도장만) | 어느 단계를 건드렸나, 실제로 효과가 났나 |

오버레이형의 "어느 핵심 단계를 건드리는가"는 **플러그인 저장소 쪽**
`contributions/<phase>/<대상>.md`의 frontmatter `target:`에서 읽어야 한다. 대상 프로젝트에는 없다.

> **열린 질문 (Functional Design에서 확인)**: 오버레이 병합이 커밋 파일에 안 보이는 것이
> 설계상 의도(실행 시점 병합)인지, 이 버전의 한계인지. 화면에서는 일단
> "합성됨 (효과는 기록에서 확인 불가)"로 사실만 적는다.

---

## 4. "실제로 돌았다"는 증거 — 감사 기록

플러그인이 추가한 단계가 실행되면 감사 기록(`audit/*.md`)에 **핵심 단계와 똑같은 모양**으로 남는다:

```
## Stage Start
**Timestamp**: 2026-11-04T16:14:20Z
**Event**: STAGE_STARTED
**Stage**: prd-doc-generate
**Agent**: orchestrator
```

**감사 기록에 플러그인 귀속 필드(`**Plugin**:`)는 없다.** 대신 **슬러그 접두어로 귀속한다.**
이것이 안전한 이유:

- 그래프 컴파일러가 **플러그인 소유 단계의 슬러그는 반드시 `<플러그인이름>-`로 시작하도록 강제**한다
  (안 지키면 컴파일 에러).
- `aidlc-`는 코어 예약 접두어라 플러그인 이름으로 쓸 수 없다.

→ `**Stage**: prd-doc-*` 매칭은 규칙으로 보장된 신뢰 가능한 귀속 경로다.
단, **매칭 기준은 `stage-graph.json`에서 읽은 플러그인 이름 목록**이어야 한다
(문자열을 추측해서 만들지 말 것).

### 그 밖의 "돌았다" 증거

- 단계 기록 폴더: `aidlc/spaces/<스페이스>/intents/<기록>/<phase>/<플러그인>-<단계>/`
  → 폴더 이름 자체가 접두어를 들고 있어 가장 읽기 쉽다.
- `prd-doc`의 경우 산출물: `aidlc/spaces/<스페이스>/knowledge/documents/prd/`

### 쓸 수 없는 것

| 파일 | 왜 못 쓰나 |
|---|---|
| `intents.json` | 스키마가 `{uuid, slug, dirName, scope, status, request}`뿐. 단계·플러그인 정보 **없음** |
| `runtime-graph.json` | `plugin` 필드 없고, `.gitignore`로 **커밋되지 않음** (기기 전용) |
| `aidlc-state.md` | 실행 단계는 **번호만** 나열(`0.1, 0.2, …`). 슬러그는 스킵된 단계에만 나옴 |
| 감사 기록의 `PLUGIN_SELECTION_CHANGED` | 유일한 플러그인 전용 이벤트지만 **선택 변경 때만** 발행. 실행 증거가 아님 |

> `PLUGIN_SELECTION_CHANGED` 모양 (참고용):
> `**Previous Selection**: all enabled (no selection)` / `**New Selection**: aidlc, prd-doc`

---

## 5. 플러그인 저장소에서 카탈로그를 자동 구성하기

대상: `/Users/jhrhee/Documents/workspace/aidlc-plugin` (플러그인마다 폴더 하나)

### 매니페스트 — `<플러그인>/.aidlc-plugin/plugin.json`

실측 전체 필드 (`prd-doc`):

```json
{
  "name": "prd-doc",
  "version": "0.1.0",
  "description": "Adds a PRD generation stage: …",
  "author": { "name": "Junghwan Rhee" },
  "dependencies": ["core"],
  "aidlc": { "contributes": { "stages": "stages/" } }
}
```

여기서 **이름·버전·설명·작성자·의존·기여 종류**가 전부 나온다.

### `aidlc.contributes`의 키는 8개로 고정이고 값도 고정 경로다

| 키 | 강제되는 값 | 뜻 |
|---|---|---|
| `stages` | `"stages/"` | 새 단계 추가 |
| `overlays` | `"contributions/"` | 기존 핵심 단계 덧붙여 수정 |
| `agents` | `"agents/"` | 새 에이전트 |
| `scopes` | `"scopes/"` | 새 스코프 |
| `sensors` | `"sensors/"` | 새 센서 |
| `knowledge` | `"knowledge/"` | 에이전트 지식 |
| `tools` | `"tools/"` | 센서 스크립트·doctor |
| `memory` | (현재 **거부**됨) | 아직 투사 미지원 |

값이 고정 경로이므로 **키 존재만 보면 기여 종류를 알 수 있다.**

### 매니페스트만으로는 부족한 것

| 빠진 것 | 어디서 얻나 |
|---|---|
| 구체적 단계 슬러그·표시 이름·페이즈·담당 에이전트·산출물·스코프 | `stages/<phase>/<슬러그>.md` frontmatter — **또는 합성된 프로젝트의 `stage-graph.json`(더 쉬움)** |
| 오버레이가 **어느 핵심 단계**를 건드리나 | `contributions/<phase>/<대상>.md` frontmatter `target:` |
| 라이선스·저장소 URL·아이콘·키워드 | **스키마에 필드 자체가 없다** (표시하지 말 것) |
| 적용 여부 | 플러그인 저장소에는 **원리상 없다.** 대상 프로젝트에서만 알 수 있다 |

### 플러그인 ID 형식

- 서드파티: `<이름>@<마켓플레이스>`. 마켓플레이스는 `aidlc.marketplace` 값, 없으면 **플러그인 이름**.
  → 현재 두 플러그인은 `prd-doc@prd-doc`, `design-handoff@design-handoff`
- 1st-party(AI-DLC 본체): `aidlc-<이름>@aidlc-plugins`

이 ID는 **하니스 설치 기록용**이다. 커밋된 기록으로 하는 판정에는 **플러그인 이름(`name`)만** 쓰면 된다.

### 출처로 등록할 수 없다 (제약)

`aidlc-plugin` 폴더에는 `aidlc/spaces/`가 **없다.** 지금의 "로컬 폴더" 출처는 그것을 요구하므로
**이 폴더는 기존 출처 종류로 등록되지 않는다.** "플러그인 폴더" 출처 종류를 새로 만들어야 한다.

판정 규칙 제안: 폴더 바로 아래 1단계 하위 폴더 중 `.aidlc-plugin/plugin.json`을 가진 것을
플러그인으로 본다. `dist/`는 `.gitignore` 대상이므로 **읽지 않는다**(기기마다 다르고 오래될 수 있음).

---

## 6. 버전을 알 수 있는 경로와 상태 어휘

### 버전 출처

| 출처 | 커밋? | 뜻 |
|---|---|---|
| `<플러그인>/.aidlc-plugin/plugin.json` → `version` | ✓ (플러그인 저장소) | **저작 버전** = 지금 최신 |
| `plugin-compose-<이름>.json` → `version` + `sourceHash` | ✓ (대상 프로젝트) | **합성 버전** = 그 프로젝트가 쓰는 것 |
| `~/.claude/plugins/installed_plugins.json` → `version`, `gitCommitSha` | ✗ 기기 전용 | 설치 실체 |
| `dist/*/.claude-plugin/plugin.json` | ✗ (gitignore) | 빌드 사본 |

→ **앱이 비교할 두 값은 "저작 버전"과 "합성 버전"이다.** 이게 "적용 버전" 표시의 근거다.

### 공식 상태 어휘 (그대로 쓸 것, 새로 만들지 말 것)

`aidlc engine plugin list --json`이 쓰는 `state` 값:

`current` · `version-differs` · `source-changed` · `not-composed` · `legacy-unstamped` ·
`installed-disabled` · `installed-missing` · `invalid-installed` · `inventory-unavailable` ·
`dependency-unmet` · `paused` · `installed-twice`

**앱이 커밋된 기록만으로 판정할 수 있는 것은 이 중 일부다:**

| 앱이 보일 상태 | 판정 근거 (모두 커밋됨) |
|---|---|
| **켜짐** | 합성 도장 있음 + (`harness.json.plugins`에 있거나 키 자체가 없음) |
| **합성됨·꺼짐** | 합성 도장 있음 + `plugins` 배열에 없음 (그래프 노드 `enabled:false`로도 확인) |
| **버전 다름** | 합성 도장 `version` ≠ 플러그인 저장소 매니페스트 `version` |
| **소스 변경됨** | 버전은 같은데 `sourceHash`가 그 버전의 것과 다름 — *주의: 해시 재계산은 앱이 못 한다. 아래 열린 질문* |
| **미합성** | 플러그인 저장소에는 있는데 그 프로젝트에 합성 도장 없음 |
| **확인 불가** | 하니스 폴더 없음 / 파일 읽기 실패 / Claude Code 아닌 하니스 |

**"설치됨" 관련 상태(`installed-missing`, `installed-disabled`, `installed-twice`)는 앱이 판정하지
않는다** — 기기 전용 정보다. 화면에 그 이름을 쓰지 말 것.

> **열린 질문**: `source-changed`를 앱이 판정하려면 `sourceHash` 재계산이 필요한데, 그 계산은
> 합성 입력 트리 전체를 읽어야 해서 읽기 전용 대시보드의 범위를 넘을 수 있다.
> Functional Design에서 "버전 다름"만 판정하고 `source-changed`는 빼는 안을 우선 검토한다.

### 참고: 실측한 `plugin list --json` 응답 모양

```json
{"schemaVersion":1,"ok":true,"code":0,"status":"ok","data":{
  "inventory":{"capability":"full-inventory","harness":"claude",
    "source":"/Users/jhrhee/.claude/plugins/installed_plugins.json",
    "installed":[],"invalid":[],"superseded":[]},
  "statuses":[{"key":"prd-doc","installedVersion":null,"composedVersion":"0.1.0",
    "state":"installed-missing","action":"attention","message":"…"}]}}
```

이 명령은 **앱이 호출하지 않는다**(앱은 명령을 실행하지 않고 파일만 읽는다).
상태 어휘와 필드 이름을 맞추기 위한 참고용이다.

---

## 7. 지금 상태 (실측, 2026-11-07)

- `prd-doc`·`design-handoff`는 **저작만 됐고 어디에도 합성되지 않았다.**
  `aidlc-atlas/.claude/tools/data/`에 `plugin-compose-*.json`이 없고,
  `stage-graph.json` 33개 노드에 `plugin` 필드가 0건이다.
- `~/.claude/plugins/installed_plugins.json`에는 `humanize-korean@im-not-ai`만 있다
  (AI-DLC 플러그인 아님).
- 따라서 **실제 모드에서 보여줄 합성된 플러그인이 현재 하나도 없다.**
  → 화면을 만들려면 **샘플 워크스페이스에 합성 도장·그래프 노드를 심은 고정 샘플 기록이 필요하다.**
  이 문서 §2·§3의 실측값을 그대로 쓰면 된다 (단, 샘플에는 지어낸 이름·버전을 쓸 것).

---

## 8. 재현 방법 (필요하면)

```bash
# 1) 변경 없이 합성 결과만 확인 (권장)
bun <atlas>/.claude/tools/aidlc-plugin-test.ts <플러그인 폴더> \
  --install <프로젝트 루트> --harness claude

# 2) 임시 복사본에 실제 합성해 파일을 관찰
#    (.claude + aidlc/spaces 만 복사하면 충분하다)
cd <임시 프로젝트> && aidlc engine plugin sync --plugin-root <플러그인>/dist/claude

# 3) 선택 바꿔 enabled:false 관찰
aidlc engine plugin select aidlc

# 4) 상태 어휘 확인
aidlc engine plugin list --json
```

`aidlc-plugin-test.ts`의 실측 출력(비파괴):

```
Plugin test: CLEAN
Composed files (5): .claude/aidlc-common/stages/operation/prd-doc-generate.md,
  .claude/skills/prd-doc-generate/SKILL.md, .claude/tools/data/plugin-files-prd-doc.json,
  .claude/tools/data/plugin-owned-prd-doc.json, …
Changed files (3): .claude/skills/aidlc/tables.md, .claude/tools/data/scope-grid.json,
  .claude/tools/data/stage-graph.json
Plugin stages present: prd-doc-generate
Idempotent second compose: true
```

---

## 9. 공식 문서 위치

`/Users/jhrhee/Documents/workspace/aidlc-workflows/docs/reference/18-plugin-mechanism.md` (801줄)

읽을 절:

| 절 | 내용 |
|---|---|
| §3 | 플러그인 구조와 매니페스트 (기여 키 8개, 고정 경로) |
| §5 | 선택(`harness.json.plugins`), `plugins` 키 없으면 전부 켜짐, paused 규칙 |
| **§5a** | **설치 인벤토리·합성 도장·sync — 이번 설계의 핵심 근거** |
| §6 | 오버레이(contribution) 병합 모양 |
| §9 | 하니스별 실제 설치 경로 |
| §10 | 불변식 |

하니스별 매니페스트 경로는 `<atlas>/.claude/tools/data/plugin-targets.json`에 기계가 읽을 수 있게 들어 있다
(`claude` → `manifestDir: ".claude-plugin"`, `harnessLeaf: ".claude"`, `installRoots: [".claude", ".gitignore", ".mcp.json", "aidlc"]`).
Claude Code 외 하니스는 공식 문서상 **"not compared: no host plugin list"**이므로
그 하니스 프로젝트는 "확인 불가"가 정상이다.
