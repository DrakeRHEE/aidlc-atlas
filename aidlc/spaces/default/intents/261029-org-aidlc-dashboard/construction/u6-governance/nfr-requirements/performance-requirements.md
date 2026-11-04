# 성능 요구 — U6 거버넌스

> 입력: `inception/requirements-analysis/requirements.md`(NFR1: 대시보드 3초, 화면 이동 1초), `construction/u6-governance/functional-design/rules.md`(BR44~BR51), `construction/u6-governance/functional-design/functional-spec.md`(W26~W29), U1~U5 `performance-requirements.md`(NFR1.1~NFR1.51, 그대로 유효).
>
> 측정 조건: U4·U5와 같다. **시연 규모** = 데모 데이터 + 이 저장소 자신의 기록. **설계 한계 규모** = 시험 안에서 만든 합성 스냅샷: 프로젝트 200개(워크스페이스 400개, 프로젝트마다 하니스 1~2개), 인텐트 2,000개, 카탈로그 항목 500개(BR44.1 상한), 스페이스마다 문서 50개(합 2,000개), 버전 표식 이력은 하니스마다 30개. 캐시 있음/없음은 같은 snapshotId·카탈로그 updatedAt의 두 번째 요청 / 첫 요청. GitHub Actions에서는 시간 판정에 2배 여유.

| ID | 요구 | 목표 | 확인 방법 |
|---|---|---|---|
| NFR1.52 | `GET /plugin-status?page=` (서버 쪽 쪽 나눔: 프로젝트 50행씩) | 설계 한계 규모(프로젝트 200 × 항목 500 × 하니스 ≤2 = 칸 줄 최대 200,000, 한 쪽 최대 50,000): 캐시 있음 300ms, 없음 1초 이내(전체 판정 + 한 쪽 직렬화). 응답 크기 한 쪽 4MB 이하 — 계산: 칸 줄은 행마다 항목 순서대로의 배열에 `{ h, s, r?, f?, i?, d? }`(하니스·상태·이유·이유 파일 짧은 코드, pluginKey·matchedBy는 넣지 않고 `GET /plugin-status/cell`로 따로)로 담아 줄당 최대 약 70바이트(이유 파일 `.claude/settings.json` 포함), 50,000 × 70 ≈ 3.5MB | 통합 시험(응답 바이트 측정): 모든 칸 줄에 이유·이유 파일이 붙은 최악 합성 입력 |
| NFR1.53 | `GET /catalog`, 등록·수정·삭제 | 항목 500개에서 읽기 100ms, 쓰기(검사 + 구역 쓰기) 300ms 이내 | 통합 시험 |
| NFR1.54 | 버전 경로(`/versions/summary`, `/projects/{key}/versions`, `/intents/{key}/version`)와 `/documents` | 설계 한계 규모: 캐시 있음 100ms, 없음 500ms 이내 | 통합 시험 |
| NFR1.55 | 플러그인 화면(카탈로그·적용 현황·버전 탭)과 사내 문서 화면이 열려 다 보임 (FR4.7 이동 1초) | 시연 규모 1초 이내. 적용 현황 표는 설계 한계 규모에서도 첫 50행을 1초 안에 그림(쪽 나눔 50행) | 끝-끝 시험(시연) + 화면 시험(설계 한계, 시간 측정) |
| NFR1.56 | 다른 화면의 U6 칸(플러그인 켜짐 수, 버전, 문서)은 따로 불러와 그 화면의 첫 표시를 늦추지 않음 | 칸 응답이 늦어도 U3·U4 내용이 먼저 보임 | 화면 시험(늦은 가짜 API) |

## Assumptions & Open Questions

None.
