# 미결 사항

- 상세 통합(pdc) 미결은 스킨 레포(`ayrow-cafe24-skin-2026`) `docs/changelog/open-items.md`에 모아 둠 (2026-11-11)
- 2026-11-15 · GitHub 리포 이름을 `ayrow-product-detail`로 바꾸고 로컬 원격 주소 갱신(로컬 폴더 이름은 바꿈)
- 2026-11-16 · 상품정보제공 고시 관리자 입력 — `bio-elixir/cafe24-admin/bio-elixir-product-service-info.html` · `set/cafe24-admin/set-product-service-info.html`. 키트 선베일 주의사항 4 · 6과 영문 회사명 표기가 기존 선베일 고시와 다름 — 어느 쪽이 맞는지 확인
- 2026-11-16 · 키트 상세 HTML 다시 붙여 넣기 · skin10에 `pdc-set.css` 올리기(Whereable Beauty 구간)
- ~~2026-11-17 · `main` 병합분 원격(origin) push 안 함 — `main` · `feat/bio-elixir-pdp` push 여부 결정~~ (2026-11-17 해결: `main` push됨 · 로컬 `feat/bio-elixir-pdp` 삭제)
- ~~2026-11-25 · 키트 임상 진정 사진 대상자 최종 선택 — 지금 S15 · 후보 비교 시트 `docs/enhancement/skin-longevity-kit/review/soothing-candidates/index.html`~~ — 2026-11-25 해결: S21로 교체
- 2026-11-25 · 키트 임상 색소침착 통계 주석에 ŦŦ 설명을 더함(개편안에 없음) — 클라이언트 확인
- 2026-11-25 · 진정 후보 8명 모두 자외선 조사 전부터 무도포 부위 a*가 더 높음 — 같은 시점(2주 후) 비교 사진의 차이에 처음 차이가 섞인다는 점을 클라이언트와 공유할지
- 2026-11-25 · 키트 임상 개편 반영 — 새 이미지 2장(`kit-clinical-pigment-2w-none/kit.jpg`) CDN `/web/src/set/` 업로드 · skin10 `pdc-set.css` 업로드 · 관리자 상세 HTML(`set-pdc.html`) 다시 붙여 넣기 → 슬라이더 · 그래프 동작 확인
- 2026-11-25 · 키트 임상 진정 사진 교체분 — 새 이미지 2장(`kit-clinical-soothing-s21-2w-none/kit.jpg`)도 CDN `/web/src/set/`에 업로드
- 2026-11-25 · 키트 임상 개편판을 복사한 상품에서 미리보기 — 원본 상품에 반영하면 스킨 `pdc-set.css`의 이전 구조 `pdc-set-clinical` 블록과 그 반응형 규칙 지우기
- 2026-11-26 · 키트 임상 진정 통계 주석에도 ŦŦ 설명을 더함(수정사항 원문은 ※ · ##만) — 색소침착 ŦŦ 항목과 함께 클라이언트 확인
- 2026-11-26 · 진정 · 색소침착 사진 4장을 가로 띠(401×176)로 다시 자름(파일 이름 같음) — CDN 업로드는 이 판으로 한 번에
- 2026-11-26 · 키트 FAQ 4번 "총 78%의 피뿌리풀 유래 원료" — 엘릭서 상세의 74% + 4%(처방 투입량 기준) 표기와 합산 표현이 괜찮은지 확인
- 2026-11-26 · 진정 후보 비교 시트 이미지(`review/soothing-candidates/img/*.jpg`)는 `.gitignore`(docs/enhancement/**/*.jpg)라 커밋되지 않음 — 다른 사람이 보려면 png로 바꾸거나 예외 추가
