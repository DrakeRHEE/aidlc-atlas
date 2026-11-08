# 확장 설계 — U21 플러그인 확산·좁은 화면·콘솔 오류

> 입력: `nfr-requirements/scalability-requirements.md`(NFR1.216~217), performance-design 1~2절.

- **순수 접기 케이스**(NFR1.212·1.216): `tests/u21-polish-spread/server/plugin-spread.test.ts`가 `AidlcAdoptionSummary`를 **직접** 만든다(프로젝트 2,000개, 열 50개, 조직 10개, 그중 한 조직은 전 프로젝트 unknown). 가짜 문도 U6도 끼우지 않으므로 접기 비용만 잰다.
- **실제 U6 케이스**(NFR1.218): `tests/u21-polish-spread/server/perf/spread.test.ts`가 `tests/u6-governance/fixtures/synth-governance.ts`(U6용 **원시 스냅샷** 생성기 — 검토 M-1의 교정)로 2,000×50 스냅샷을 올리고 실제 U6·U8을 연결해 첫 확산 요청을 잰다. 한도는 U16과 같은 값(cold 1,000ms·warm 300ms·4MB). **조직 정보(검토 R-5)**: 그 생성기는 U6 원시 스냅샷만 만들고 확산 줄에는 조직 이름이 필요하므로, 그 시험은 `u8-setup.ts`가 실제 U3를 연결하는 경로를 쓰되 스냅샷의 프로젝트를 **조직 10개**로 나누어 만든다(그중 한 조직은 전 프로젝트 unknown) — 조직 이름은 U3가 그 스냅샷에서 뽑고, 디렉터리 대역을 따로 만들지 않는다.
- **가짜 문 케이스**(NFR1.211): `scale.test.ts`의 `syntheticWorld()`가 선택 파라미터로 받은 결정적 요약을 가짜 문이 즉시 돌려준다 — 기존 호출은 파라미터 없이 빈 요약을 받아 불변이다.
- **줄 수·응답 크기**(NFR1.217): 2,000×50에서 쓰지 않는 쌍이 응답에 없음을 단언하고 응답 바이트가 **4MB 이하**임을 함께 잰다(U16 perf와 같은 상한).

## Assumptions & Open Questions

- 없음.
