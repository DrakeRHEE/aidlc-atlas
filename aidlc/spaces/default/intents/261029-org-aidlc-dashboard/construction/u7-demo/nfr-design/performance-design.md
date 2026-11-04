# 성능·화면 품질 설계 — U7 시연

> 입력: `construction/u7-demo/nfr-requirements/`performance-requirements.md(NFR1.60~NFR1.62, NFR6.57~NFR6.62, NFR7.16~NFR7.17, NFR8.7, NFR9.14, NFR10.9, NFR11.9), `logical-components.md`, U5·U6 `performance-design.md`·`reliability-design.md`.

## 성능

| 요구 | 설계 |
|---|---|
| NFR1.60 장면 이동 1초 + 강조 3초 | 이동은 앱 라우터의 `navigate`(같은 탭, 이미 불러온 묶음). 대상 화면의 데이터는 각 단위가 이미 캐시한 API. 강조는 이동 뒤 `requestAnimationFrame`으로 한 번 찾고, 없으면 `MutationObserver`(document.body, childList·subtree, attributes 관찰 안 함)로 기다리되 콜백은 프레임당 최대 한 번 선택자를 조회하게 묶는다. 찾으면 즉시, 3초가 지나거나 장면이 바뀌거나 패널이 닫히면 바로 `disconnect`. 화면 안으로는 `el.scrollIntoView?.({ block: 'center' })`(jsdom에는 없으므로 가드) |
| NFR1.61 `/demo/featured` | 샘플 모드: 설정 파일을 시작 때 한 번 읽어 메모리(스냅샷 맞추기 반복으로 key 대조만). 실제 모드: 결과를 (snapshotId) 한 칸에 캐시. U4 집계·U5 intentCosts 자체가 캐시되어 있음 |
| NFR1.62 다른 화면을 늦추지 않음 | 패널이 닫혀 있을 때 U7의 요청은 샘플 모드 안내 줄을 위한 `/demo/featured` 한 번(`dataVersion`마다, 작은 응답, 다른 화면 요청과 따로)뿐이다. 실제 모드에서는 요청하지 않는다. 그 밖의 `/demo/featured`는 [시연 시작]과 모드 전환 뒤에만. 역할은 localStorage, 배지는 페이지가 넘긴 context로(요청 없음) |

## 신뢰성

| 요구 | 설계 |
|---|---|
| NFR6.57 모드 전환 | `GuideProvider`(라우트 전환에도 유지)가 `useShell()`의 `statusMeta.dataMode`만 본다: 이전 값이 있고(첫 /status 응답은 제외) 새 값이 다르면 — 새 스냅샷이 도착해 전환이 끝난 때 — 한 번만 `/demo/featured`를 다시 받고 지금 장면으로 다시 이동(이중 이동 막는 플래그). 전환 중에는 ShellLayout이 화면 대신 스피너를 그리므로 그 전에는 이동하지 않는다 |
| NFR6.58 설정 파일 | `featured.ts`가 JSON을 느슨하게 읽어 key가 글자·4,096자 이하·스냅샷에 있음을 확인. 깨지면 warn 로그 한 줄(`demo-guide-unreadable`, 이유 코드만)과 자동 고르기(`basis: auto`) |
| NFR6.59 생성기 | billing 인텐트를 DEMO_INTENTS에 더하고 `npm run demo:audit`로 파일을 만든 뒤 커밋 대상에 둔다. `demo:audit:check`는 그대로 verify에 있음 |
| NFR6.60 AC1.4.1 | 서버 시험이 임시 앱 루트(가짜 `.git/config` origin `https://github.com/demo-self/atlas-app`, `.claude` 폴더, 인텐트 하나의 최소 기록)를 만든다. 출처 = `listDemoSources(tempRoot, { includeSelf: true })`의 self 하나 + `listDemoSources(APP_ROOT, { includeSelf: false })`의 샘플 워크스페이스 넷(U3 `fixtures/app.ts`의 `demoSnapshot` 방식). 그 스냅샷으로 U3 계층에서 조직 3·프로젝트 5·하니스 2종을 단언하고, 미확인 참여자(billing 클론 줄)·변경 요청과 지적 처리 인텐트(orders)는 샘플 쪽에서 단언한다. 가짜 `.git`에는 객체가 없어 self 쪽 작성자는 조회 불가(`git-unreadable`)가 되며 소스 읽기는 실패하지 않는다 |
| NFR6.61 기대값 | 기대값만 고치는 기존 시험(확인 수 유지, 코드 생성 요약에 목록): (a) 웹 시험은 모두 `loadRegistrations()`(`../u*/register.ts`)로 그려 U7 상단 막대 요소가 들어가므로, 등록 단위 목록을 `toEqual`로 비교하는 U1 `app-shell.test.tsx`와 상단 막대 버튼·이름을 세는 시험, (b) 샘플 데이터 변경(billing)으로 바뀌는 U2~U6 숫자(프로젝트·워크스페이스 수, 제외 건수, 확인 불가 칸, 버전 분포, 하니스 목록), (c) '데모' 문구를 확인하는 시험 5파일·끝-끝 3파일. (d) U1 `tests/u1-walking-skeleton/web/helpers/fake-api.ts`(기본 dataMode가 demo, 모르는 경로는 throw)에 `/demo/featured` → `{ mode, featuredProjectKey: null, featuredIntentKey: null, featuredPersonId: null, basis: 'none', selfIncluded: false }` 분기를 더하고(U1 시험 도우미, 더하기만), 요청 목록(`calls`)을 정확히 비교하는 시험은 이 요청을 기대값에 넣는다. 안내 줄 요청이 실패하면 `reportError`를 거치지 않고 안내 줄만 숨긴다(오류 알림 없음). 실제 모드에서는 요청하지 않음을 확인 |
| NFR8.7 시각 | 마지막 활동 시각은 `Date.parse`(UTC 밀리초) 비교 |
| NFR10.9 빈 상태 | 대상 없음은 패널 안 Cloudscape `Alert type="info"`(오류 아님) |

## 접근성·문구

| 요구 | 설계 |
|---|---|
| NFR7.16 | 패널 머리 제목에 `tabIndex=-1`·`ref`로, 패널이 닫힘 → 열림으로 바뀐 순간에만 포커스(다시 그려질 때는 주지 않음). Esc는 패널 루트의 `onKeyDown`(포커스가 패널 안에 있을 때)만 받고, `defaultPrevented`이거나 `aria-expanded="true"`인 요소 안이면 무시, 그 밖이면 닫기 — 페이지의 Select 드롭다운 등에서 누른 Esc는 패널을 닫지 않는다(끝-끝 시험: 열린 Select에서 Esc → 패널 그대로). 닫을 때 [시연 시작] 버튼 `ref.focus()`. 강조 알림은 Cloudscape `LiveRegion` 하나(같은 문구 반복이면 비웠다가 다시 채움). 역할은 Cloudscape `Select`(라벨 '역할'). 끝-끝 axe 라이트·다크 |
| NFR7.17 | `src/web/u7-demo/messages.ts` ko·en, i18n 키 같음 시험 |

## 관측·유지보수

| 요구 | 설계 |
|---|---|
| NFR6.62 | `featured.ts`가 대표 대상을 만들 때 debug `demo-featured`(mode, basis, ms) |
| NFR11.9 | 장면은 `scenes.ts`의 배열 하나. 끝-끝 시험이 장면 8개의 강조 대상을 샘플 데이터로 찾음(다른 단위 testid가 바뀌면 실패) |
| NFR9.14 | `vitest.config.ts` include에 `tests/u7-demo/**`(server·web), 경로 기준은 더하지 않음(전체 80 그대로) |

## Assumptions & Open Questions

None.
