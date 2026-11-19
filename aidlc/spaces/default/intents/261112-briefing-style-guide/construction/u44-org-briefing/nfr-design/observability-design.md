# 관측 설계 — U44 u44-org-briefing

> 입력: NFR 요구 `observability-requirements.md`(NFR2.449, NFR12.441), U36 로그 여덟 줄, project.md Forbidden

| 요구 | 설계 |
|---|---|
| NFR2.449 새 로그 줄 없음 | 조직 호출은 기존 브리핑 로그 줄을 그대로 쓴다. 필드 `scopeKind`의 값이 'org'일 뿐이다. 묶음 메모(PD-1)는 로그를 남기지 않는다. 메모를 다시 만든 횟수는 시험용 계수(`packBuilds`, 지금 있음)로만 본다 |
| NFR12.441 캡처와 수동 확인 | Build and Test 계획이 캡처 표에 '대시보드 조직 줄(접힘·펼침) × 라이트·다크 × 1440px'을 더한다. 샘플 모드로만 찍는다. 실제 Bedrock 1회 확인의 묶음 선택지에 조직 범위를 넣는다(팀 관행 네 단계 그대로) |

- 화면 알림·대시보드는 없다(로컬 앱).
