# 확장 요구 — U6 거버넌스

> 입력: `inception/requirements-analysis/requirements.md`(NFR1 시연 규모), `performance-requirements.md`(설계 한계 규모), `construction/u6-governance/functional-design/rules.md`(BR44.1, BR47.1), U2~U5 `scalability-requirements.md`.

로컬 단일 사용자 앱이다. 여러 사용자·서버 여러 대는 범위 밖이다.

| ID | 요구 | 목표 | 확인 방법 |
|---|---|---|---|
| NFR1.57 | 설계 한계 규모 | 프로젝트 200(워크스페이스 400), 카탈로그 항목 500, 문서 2,000에서 NFR1.52~NFR1.54를 지킨다. 적용 현황은 서버가 50행씩 쪽 나눔(`page`, `meta.page`), 화면은 열(항목)을 가로 스크롤 + 이름 거르기 | 성능 시험이 합성 스냅샷을 씀 |
| NFR1.58 | 메모리 | 설계 한계 규모에서 U6이 더하는 메모리(적용 현황 판정 캐시 + 버전·문서 색인) 30MB 이하. 계산: 판정은 칸 줄마다 객체 대신 행 × 항목 × 하니스의 상태·이유 코드를 `Uint8Array` 두 개(200,000바이트 × 2)와 행별 작은 보조 표(맞은 pluginKey는 행·항목 Map에만, 대부분 비어 있음)로 들어 1MB 안팎, 버전·문서 색인은 문서 2,000개 × 수백 바이트 ≈ 1MB, 직렬화는 요청한 한 쪽만. 캐시는 (snapshotId, 카탈로그 updatedAt, 모드) 열쇠 한 칸, 바뀌면 이전 것을 통째로 버림(강한 참조 하나) | 메모리 시험(`--expose-gc`, gc 뒤 세 번 최소값). WeakRef는 시험에서 이전 캐시가 풀렸는지 관찰하는 용도로만 쓰고 캐시 자체는 강한 참조다 |
| NFR1.59 | 카탈로그 파일 크기 | 항목 500개 상한에서 구역 파일 2MB 이하. 계산(BR44.1 상한, 글자 칸은 UTF-8 최대 3바이트, docLink·pluginIds는 ASCII만): name 100×3 + tool 100×3 + description 500×3 + docLink 500 + pluginIds 6×100 + 키·ID·시각·JSON 꾸밈 약 400 = 약 3.6KB × 500 ≈ 1.8MB. JSON 이스케이프: 제어 글자는 BR44.1이 거절하고 허용되는 줄바꿈·따옴표·역슬래시는 2바이트라 3바이트 계산 안에 든다. 글자 수는 코드 포인트로 세므로 4바이트 글자(이모지 등)로만 모든 칸을 채운 최악은 약 2.2MB까지 갈 수 있고, 이는 허용한다(일반 입력 목표는 2MB, 상한은 항목 500·본문 64KB로 묶임) — 코드 생성 리뷰 뒤 결정 | 단위 시험: 모든 칸을 한글 최대 길이로 채운 500개 저장 → 2MB 이하, 그 파일로 NFR1.53 쓰기 시간 측정 |

## Assumptions & Open Questions

None.
