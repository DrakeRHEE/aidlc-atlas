# 관측 요구 — U31 u31-read-robustness

> 입력: `construction/u31-read-robustness/functional-design/functional-spec.md`(4.1·4.2·4.8절, 8절 화면 상태), `rules.md`(BR312.6, BR315.2·315.4, BR317.2, BR318.1·318.2), `inception/requirements-analysis/requirements.md`(NFR2, NFR6), 팀 관행 Deployment(운영 환경 없음, 관측 단계 건너뜀), 지금 로그(`reread/manager.ts`의 다시 읽기 로그 줄, `src/server/log.ts` pino).

운영 환경이 없으므로 지표 수집·알림 체계는 두지 않는다. 사람이 보는 신호는 화면의 알림과 진행 막대, 개발자가 보는 신호는 서버 로그 줄이다.

| ID | 요구 | 판정 기준 |
|---|---|---|
| NFR6.319 | 화면이 상태를 알린다. 실패해서 오래된 출처는 실패 알림 줄에 시각을, 읽는 중·캐시 출처는 읽는 중 알림에 진행 막대와 시각을 보인다(BR317.2). 진행이 사라지면 알림도 사라진다. | 화면 시험, e2e |
| NFR6.320 | 서버 로그에 고정 이름의 줄을 남긴다. 값은 출처 id, 바이트·파일 수, 시간(ms), 이유 이름뿐이다(NFR2.313·2.316). 줄 이름은 다음과 같다. `reread-on-time`(끝난 출처 수, 이어 읽는 출처 수), `reread-continuation-done`(출처 id, ok/failed, ms), `source-stalled`(출처 id, 마지막 진척 뒤 ms), `large-file-skipped`(출처 id, 바이트), `read-cache-loaded`(출처 수, 바이트, ms), `read-cache-discarded`(출처 id, 이유), `read-cache-written`(출처 id, 바이트, ms), `read-cache-write-failed`(출처 id, 오류 이름), `read-cache-cleared`(파일 수). | 서버 시험(줄 이름과 필드 목록, 표본 글자 0건) |
| NFR6.321 | 로그 양을 묶는다. 출처마다 읽기 한 번에 줄 몇 개뿐이다. 진행 값은 로그에 쓰지 않고 `GET /status`로만 본다. 파일마다 줄을 남기는 것은 `large-file-skipped`뿐이다(64 MiB를 넘는 파일만). | 서버 시험(파일 1,000개 출처 한 번 읽기 → 로그 줄 수 상한) |
| NFR6.322 | 오류 로그는 이름·코드·종류만이다(BR318). 그래서 로그만으로는 원인 글자를 알 수 없다. 원인을 좁히는 데에는 오류 이름·코드·출처 id·줄 이름을 쓴다. | NFR2.316과 같은 시험 |

## 메모

- 읽기 문제(`too-large`, `broken-line` 등)는 지금처럼 화면의 읽기 문제 목록에 파일 경로와 함께 보인다. 로그에는 경로를 남기지 않는다. 경로는 화면에서 보는 것이고, 기록 글자는 어디에도 남기지 않는다.
