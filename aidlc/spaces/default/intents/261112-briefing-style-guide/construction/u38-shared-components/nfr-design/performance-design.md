# 성능·묶음 설계 — U38 u38-shared-components

> 입력: `nfr-requirements/performance-requirements.md`(NFR1.381~1.382, NFR8.381~8.384), `security-design.md` 2절(판 변수 수), `functional-design/{functional-spec,frontend-components}.md`, U32 뒤 실측(Node 22 진입 702,031B, 한도 709,610B, 여유 7,579B), `scripts/check-bundle.mjs`(delta-chip 4,096B, 지금 912B; 금지 문자열 2개).

## 1. 그리는 일 (NFR1.381·1.382)

- 측정 훅·크기 관찰자·resize 리스너를 더하지 않는다. 히어로 고정 틀(`block-size: 136px`, flex 열), 스파크라인 두 겹(SVG 둘), 숫자 칸 정렬(`text-align: end`)은 모두 CSS다.
- 스파크라인 점 겹은 viewBox 없는 SVG라 브라우저가 % 좌표를 직접 계산한다. JS 측정이 없다.
- 첫 열 고정은 Cloudscape 표의 기능이다. 이미 그 코드는 진입에 있다(표를 쓰는 화면이 진입에 있음).
- 기존 시간 시험(대시보드 첫 표시 3초, 화면 이동 1초, perf 7파일)을 한도를 바꾸지 않고 다시 돈다.

## 2. 진입 묶음 (NFR8.381~8.383)

| 항목 | 어림(gzip) | 근거 |
|---|---|---|
| 판 변수 44선언 + 판 글자 변수 22선언(라이트·다크) | 약 700B | 선언 하나 약 45B, hex는 잘 줄지 않음 |
| 새 부품 다섯 + 바뀐 공용 부품 | 약 900B | PageHeader·TintedBadge·GaugeCell·TableViewToggle·표 도우미 |
| 새 문구 약 15쌍 | 약 800B | 화면 설명 8쌍이 대부분(한글 3바이트) |
| 합 | 약 2,400B | 목표 +2,500B 안 |

- **측정 세 지점**(Node 26·Node 22 둘 다):
  1. 고치기 전
  2. 판 변수와 부품만 넣은 뒤(문구 전)
  3. 다 넣은 뒤

  세 숫자를 코드 요약에 적는다. 판정은 Node 22 숫자다. 2와 3의 차이로 문구 몫을 따로 적는다. 화면 설명 8쌍은 한글이라 어림(800B)보다 클 수 있다. 목표를 넘으면 문구가 큰 항목인지 코드 요약에 남긴다(검토 Minor).
- 구간 규칙(NFR8.382):
  - +2,500B 이하면 진행한다.
  - 넘으면 (1) 쓰지 않는 의미의 판 변수를 지우고, (2) 두 모드 값이 같은 다크 덮어쓰기를 지운다.
  - 그 뒤 +3,500B 이하면 진행하고 이유를 적는다.
  - 그 뒤에도 넘으면 멈추고 묻는다.
- 판 hex 표는 `theme-values.ts`에 있다. 진입 코드는 이 파일을 가져오지 않는다(security-design.md SC-4).
- 대시보드의 `DASHBOARD_MAX_WIDTH` 삭제와 `ShellLayout` 기본값은 바이트가 거의 같다.

## 3. 지연 청크 (NFR8.384)

| 청크 | 지금 | 이 단위 뒤 어림 | 한도 |
|---|---|---|---|
| delta-chip | 912B | 약 1,050B(크게 문구·정확한 값 줄) | 4,096B |
| value-insights | 7,288B | 그대로(히어로 표 "—"만) | 30,720B |
| empty-states | 2,011B | 그대로 | 4,096B |
| report-charts | 8,478B | 그대로 | 10,905B |
| anomalies | 3,276B | 그대로(심각도 배지는 이 단위 밖) | 16,384B |

- 크게 문구 둘과 정확한 값 템플릿은 델타 칩이 쓰는 문구다. 지금 칩 문구가 있는 곳(진입의 `u10.visual.delta.*`)에 둔다. 진입 어림에 이미 들어 있다.
