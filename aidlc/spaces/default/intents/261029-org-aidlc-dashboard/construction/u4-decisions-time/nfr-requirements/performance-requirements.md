# 성능 요구 — U4 의사결정과 시간

> 입력: `inception/requirements-analysis/requirements.md`(NFR1: 화면 이동 1초, 찾기 1초), `construction/u4-decisions-time/functional-design/rules.md`(BR26~BR33), `construction/u4-decisions-time/functional-design/functional-spec.md`(W17~W21), U1~U3 `performance-requirements.md`(NFR1.1~NFR1.33, 그대로 유효).
>
> 측정 조건: 이 컴퓨터, 앱이 뜬 상태. **시연 규모** = 데모 데이터 + 이 저장소 자신의 기록(인텐트 하나에 감사 기록 항목 약 2,000개). **설계 한계 규모** = 시험 안에서 만든 합성 기록: 인텐트 2,000개, 감사 기록 항목 합 20,000개(U2 NFR1.10·NFR1.16과 같은 기준), 그중 가장 큰 인텐트 하나에 항목 5,000개·클론 30개·의사결정 점 2,000개(저장소에 커밋하지 않음). 캐시 있음/없음은 U3와 같은 뜻(같은 snapshotId·매핑표 버전의 두 번째 요청 / 첫 요청). GitHub Actions에서는 시간 판정에 2배 여유.

| ID | 요구 | 목표 | 확인 방법 |
|---|---|---|---|
| NFR1.34 | 인텐트 상세가 열려 요약·타임라인·그래프·피드·산출물이 모두 보임 (FR4.7 이동 1초) | 시연 규모 1초 이내 | 끝-끝 시험: 이 저장소 자신의 인텐트(약 2,000 항목) |
| NFR1.35 | `/intents/{key}/stages`·`/events`·`/outputs` 응답 | 가장 큰 인텐트(5,000 항목): 캐시 있음 200ms, 없음 500ms 이내 | 통합 시험 |
| NFR1.36 | 그래프 그리기(C12 계산 + SVG) | 점 2,000개·레인 10개에서 500ms 이내, 점 누름 → 상세 100ms 이내 | 화면 시험(시간 측정) |
| NFR1.37 | 의사결정 찾기 (AC2.11.1) | 시연 규모 1초 이내(화면에 결과), 설계 한계 규모 서버 응답 캐시 있음 300ms·없음 1초 | 통합 시험 + 끝-끝 시험 |
| NFR1.38 | `/decisions/totals`(전체·조직·프로젝트·팀) | 설계 한계 규모: 캐시 있음 200ms, 없음 1초 | 통합 시험 |
| NFR1.39 | `/decisions/recent` | 설계 한계 규모: 캐시 있음 100ms | 통합 시험 |
| NFR1.40 | 산출물 열기: `/outputs/content` 응답 + 그리기 | 응답: 1MB 문서 300ms 이내. 그리기는 크기별 단계: 256KB 이하 .md는 마크다운으로 꾸며 500ms 이내, 256KB 초과는 꾸미지 않고 원문 글자(줄바꿈 유지)로 300ms 이내 + '큰 문서라 원문 글자로 보입니다' 안내. 목표는 실제 브라우저(Playwright chromium)에서 잰다 | 통합 시험(응답) + 끝-끝 시험(256KB .md, 1MB .md) |

- 다시 읽기(U2)와 시작(U1) 목표는 그대로다. U4 계산은 스냅샷을 바꿔 끼운 뒤 첫 요청에서 한다.

## Assumptions & Open Questions

None.
