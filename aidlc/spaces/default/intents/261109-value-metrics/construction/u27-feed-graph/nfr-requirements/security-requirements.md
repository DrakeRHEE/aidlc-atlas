# 보안·품질 요구 — u27-feed-graph

> 입력: `construction/u27-feed-graph/functional-design/{functional-spec,rules,frontend-components}.md`(BR251~253), `inception/requirements-analysis/requirements.md`(NFR2·NFR3·NFR4·NFR8·NFR9·NFR10·NFR11), `inception/contract-design/contract-summary.md`(이 단위 새 계약 없음), codekb `technology-stack.md`.

| ID | 요구 | 근거 | 검증 |
|---|---|---|---|
| NFR2.271 | 새 경로·새 쓰기·새 입력 표면 없음 — 변경은 web-u4 화면뿐. 기록에서 온 글자(질문·답변·단계명)는 지금처럼 React 글자 자식으로만 그린다(접힘 줄·툴팁 포함). 새 `dangerouslySetInnerHTML` 없음 | NFR2 | 코드 검토 + 기존 보안 시험 녹색 |
| NFR3.271 | 피드 묶음·그래프 라벨이 있는 인텐트 상세에서 axe 위반 **등급 무관 0건**, 라이트·다크 둘 다. 묶음 토글은 button+aria-expanded, 라벨 레이어는 role=group + 포커스 그룹(하나의 Tab 정지점, 화살표 이동 — BR252.4), **히트 영역의 역할은 기존 그래프 마크 선례와 같은 button 계열**(NFR 검토 R-06 — 역할 없는 SVG 요소에 tabindex·aria-label만 달면 axe 위반), 기존 role=img·`<title>` 은퇴(FD 검토 R-05). **getBBox 교차 검사(AC8.1.1 — NFR 검토 R-02)**: 겹침이 실제로 생기는 데이터(숨은 라벨 ≥1·보이는 라벨 ≥2를 먼저 단언해 검사가 헛돌지 않게)와 고정 화면 폭에서, 첫 화면과 확대 후 두 상태 × ko·en 각각 보이는 라벨끼리 교차 0건을 단언한다. **여유 간격은 GitHub Actions Linux 글꼴에서도 교차 0건이어야 한다**(CI 글꼴 차이로 깨진 fcf8c1f 선례) | NFR3, team.md, BR252 | e2e axe(라이트·다크) + 조건 갖춘 getBBox 교차 검사 |
| NFR4.271 | 시험 데이터는 전부 지어낸 값 — 기존 데모·fixture 체계 재사용 | NFR4 | 시험 데이터 리뷰 |
| NFR8.271 | 새 문구(묶음 건수·답변 기록 묶음 문구·라벨 그룹 안내)는 ko·en 모두 web-u4 messages에 | NFR8, BR251.2·252.4 | 단위 시험(ko·en) |
| NFR7.271 | 화면 구조 변경 시 기존 시험이 확인하던 내용(피드 배지·사람·필터·?event=, 그래프 라벨·접근성 — `graph-a11y.test.tsx`의 `u4-graph-boundary` 기대값 등)은 새 구조의 시험으로 옮기고 단언 수를 유지한다(이유는 코드 요약에). 시연 가이드 8장면 중 피드·그래프가 나오는 장면은 그대로 동작한다 | NFR7, BR253.2, NFR 검토 R-05 | 기존 시험 갱신 리뷰 + e2e |
| NFR9.271 | 줄 커버리지 80% 바닥·경로별 기준 불변. **신설 순수 2파일 — `feed/feed-groups.ts`와 별도 파일 `graph/label-visibility.ts`(layout.ts 안이 아니라 분리 — layout.ts는 경로 기준에 없어 신설 논리가 기준 밖으로 샌다, NFR 검토 R-04) — 를 PATH_TARGETS에 100%·소유 `u27-feed-graph`로 등재**(둘 다 신설이라 U26의 소유-유지 선례와 달리 자기 소유가 자연스럽다). 정확한 등재 형식은 NFR 설계. 기존 기대값 갱신은 단언 수 유지 + 이유 기록(BR253.2) | NFR9, team.md, NFR 검토 R-04 | vitest 커버리지 + 기대값 리뷰 |
| NFR10.271 | 새 실행 의존 0 — `package.json`·`package-lock.json` 불변. 진입 묶음(**gzip 바이트** 기준) 한도 709,610B, 직전 실측 703,720B — 여유 5,890B는 **남은 화면 단위(U24·U25·U28)와 나눠 쓰므로 U27의 몫은 +1,500B 이하**로 잡는다(NFR 검토 R-01; U24가 L이라 가장 큰 몫이 필요). DecisionFeed·DecisionGraph는 register.ts에서 정적 import라 넘칠 때 바로 지연 청크로 뺄 수 없다 — 넘치면 **라벨 툴팁 계층만 지연 로드**로 떼고, check-bundle의 진입 정적 경로 목록에서 빠졌는지 확인한다 | NFR10, NFR 검토 R-01 | 저장소 검사 + verify 묶음 실측(몫 확인) |
| NFR11.271 | 경계 유지 — 변경은 web-u4 폴더 안(+ messages)뿐, 서버·계약·다른 화면·visual-kit 불변. 새 색 참조는 `--atlas-g-*` 공용 변수만(U28 합격 기준 보호) | NFR11, BR253.1 | ESLint 경계 + 코드 검토 |

## 위협 고려

- **입력 주입**: 새 입력 표면 없음 — 묶음·라벨은 서버가 이미 주는 이벤트·경계 데이터의 재배치다(NFR2.271).
- **정보 노출**: 새 데이터 노출 없음 — 접힘 줄·툴팁은 이미 화면에 있던 값의 요약 표기다.
- 인증·인가: 로컬 단일 사용자 앱 — 기존대로 없음(범위 밖).

## Assumptions & Open Questions

- 없음.
