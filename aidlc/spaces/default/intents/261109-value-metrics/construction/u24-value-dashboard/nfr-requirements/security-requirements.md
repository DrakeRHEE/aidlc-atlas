# 보안·품질 요구 — u24-value-dashboard

> 입력: `construction/u24-value-dashboard/functional-design/{functional-spec,rules,frontend-components}.md`(BR221~228), `inception/requirements-analysis/requirements.md`(NFR2·NFR3·NFR4·NFR7·NFR8·NFR9·NFR10·NFR11), `inception/contract-design/contract-summary.md`(C40~C43), codekb `technology-stack.md`.

| ID | 요구 | 근거 | 검증 |
|---|---|---|---|
| NFR2.241 | 새 서버 코드 없음 — 화면은 U23의 기존 경로만 부른다. 기준선 입력값은 서버가 경계 검증(C41 400)하고 화면 검증은 UX일 뿐. 기록에서 온 글자(조직 이름 등)는 React 글자 자식으로만, 응답·로그에 개인 정보 추가 없음 | NFR2 | 기존 보안 시험 녹색 + 코드 검토 |
| NFR3.241 | 재배치된 대시보드(리드·보증·절감·규모 행 포함)·설정 기준선 섹션·요약 탭 줄에서 axe 위반 **등급 무관 0건**, 라이트·다크. [추정] 배지·상태 안내는 색만으로 구분하지 않음(글자 병행). 폼은 가시 라벨 + FormField 오류, 키보드 조작 전부 가능. **절감 4상태의 e2e 생성법(NFR 검토 R-04)**: 상태별 axe는 `page.route`로 insights 응답을 치환해 만들고(쓰기 없음), 기준선 저장 폼 e2e만 임시 작업 공간(U26 trace.spec.ts 선례) 또는 명세 끝 원복으로 — 다른 명세와 상태가 섞이지 않게 | NFR3, team.md, NFR 검토 R-04 | e2e axe(라이트·다크, 절감 4상태 route 치환·펼침 열림 포함) |
| NFR4.241 | 시험 데이터·샘플 값 전부 지어낸 값(샘플 기준선은 U23 기본값 재사용) | NFR4, FR12.2 | 시험 데이터 리뷰 |
| NFR7.241 | 기존 화면 시험이 확인하던 내용(대시보드 배치·온보딩 조건·요약 줄·U18 접힘·설정 기존 항목)은 새 배치의 시험으로 옮기고 단언 수 유지(이유 기록). 시연 가이드 8장면 중 대시보드·설정 장면 동작 유지. "자세한 숫자" 머리글 count 불변(BR226.2) | NFR7, BR228.1 | 기존 시험 갱신 리뷰 + e2e |
| NFR8.241 | 새 문구(리드 템플릿·카드·폼·안내) 전부 ko·en — `u10.value.` 접두사만(u10.visual. 금지), 서버 labelKey는 `u10.value.basis.<labelKey>` 대응·모르는 키 생략 | NFR8, BR223.2·228.2 | 단위 시험(ko·en) |
| NFR9.241 | 커버리지 바닥·경로별 기준 불변. **신설 순수 파일 2개를 PATH_TARGETS에 등재**(기존 형식 95%, 소유 `u24-value-dashboard`, 실측 100% 기록 — U27 선례): `lead-template.ts`(문장 조립)와 `insights-view.ts`(가칭 — labelKey 대응·unit별 형식·조각별 생략 판정·절감 4상태 분기의 순수 표시 계산; NFR 검토 R-05로 부품 밖 분리 확정). 캐시 중복 억제 로직은 훅 안에 두되 단위 시험 3개(NFR1.242)로 커버. **새 시험 폴더 등재**: server include `tests/u24-value-dashboard/web/**/*.test.ts`, web include `tests/u24-value-dashboard/web/**/*.test.tsx`(U27 선례). 설정 시험 기대값 갱신은 단언 수 유지 | NFR9, team.md, NFR 검토 R-05 | vitest 커버리지 + 기대값 리뷰 |
| NFR10.241 | 새 실행 의존 0. 진입 묶음(gzip) 한도 709,610B·직전 704,965B — **남은 여유 4,645B에서 U24 몫 +2,500B 이하**(실측 +2,458B로 충족, 진입 707,423B). **남은 여유 2,187B의 배분**(코드 검토 R-02): U25 +1,200B 이하(히어로 칩·지렛대 문구 — 기존 델타 표기를 교체하는 변경이라 순증이 작다), U28 +600B 이하(색 변수 치환·빈 상태 적용 — 거의 중립), U29 +200B 이하(서버 파싱 중심, 화면은 기존 조각 분기). 어느 단위든 자기 몫을 넘으면 한도를 바꾸지 않고 지연 분리 또는 요청자 질문으로 간다. 구성(NFR 검토 R-01): **메시지·등록·훅은 지연 분리해도 진입에 남는다**(registry eager glob — u9 lazy() 선례에서도 messages는 진입; ko·en 50~60쌍 예상 ≈1.6~2KB gzip)는 전제로, **부품 코드는 처음부터 지연 분리**한다 — u9 선례의 등록 수준 `React.lazy()`(자리 부품 5개) + web-u2가 직접 배치하는 BaselineSettingsSection도 `lazy()` import(Suspense — 설정 화면이 열릴 때 로드), 이름 붙은 묶음 그룹(`value-insights`)을 vite 그룹·check-bundle 경로 한도에 등재(U19·U21 선례). **분리 뒤에도 몫을 넘으면 한도를 바꾸지 않고 요청자에게 묻는다**(멈춤 조건). U29 몫은 불필요 — U29는 서버 파싱 + U24의 ScaleRow가 이미 갖는 testMetrics 분기 조각이라 새 화면 코드가 사실상 0 | NFR10, NFR 검토 R-01 | verify 묶음 실측(몫 확인) + check-bundle 경로 한도 |
| NFR11.241 | 경계 — 새 폴더 u10은 visual-kit·contracts·u3 slots 도우미만 가져오고, web-u3·u4는 u10을 가져오지 않는다(자리 등록). **ESLint 규칙 모양(NFR 검토 R-06)**: `WEB_RESTRICTED_PATTERNS`에 웹 `src/web/u10-value-insights/` 금지 패턴을 더하고, u10 자기 폴더와 web-u2(직접 배치 허용)에 예외 블록(u8 블록 선례), u10 폴더 자신의 수입 허용 목록(visual-kit·contracts·u3 slots)도 같은 블록에서 강제. 새 색 참조는 `--atlas-g-*`만 | NFR11, ADR-002, BR228.2, NFR 검토 R-06 | ESLint 경계 + 코드 검토 |

## 위협 고려

- **입력 주입**: 기준선 두 숫자+통화 열거뿐 — 서버가 경계 검증(U23 구현). 화면은 숫자 입력 필드.
- **정보 노출**: 새 데이터 노출 없음 — 전부 서버가 이미 주는 집계 값의 표시.
- 인증·인가: 로컬 단일 사용자 — 기존대로 없음(범위 밖).

## Assumptions & Open Questions

- 없음.
