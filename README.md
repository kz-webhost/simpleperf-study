# simpleperf 관측 노트

Android simpleperf의 원리와 사용법을 배우는 10개 페이지의 한국어 HTML 문서. 큰 그림에서 시작해 직접 사용법을 익힌 뒤, 실제 AOSP 샘플과 커널·호출 스택 내부 동작으로 들어간다. 왼쪽 장 목차, 장내 목차, 검색, 복사, 읽음 기록과 조작형 학습 도해를 제공한다.

## 보기와 수정

```sh
python3 -m http.server 8767 --bind 127.0.0.1
python3 tools/build.py
python3 tools/check.py
```

콘텐츠 원본은 tools/build.py다. 생성된 HTML과 검색 색인도 함께 커밋한다. 외부 폰트·라이브러리·런타임·분석 서비스가 없으며 읽음 기록은 localStorage에만 저장한다. 정적 본문·도해·원시 출력과 필드 설명은 JavaScript 없이도 읽을 수 있다.

## 학습 순서

1. index.html: 실행 → 샘플 → 보고서, CPU 시간과 전체 지연, 샘플링 실험
2. first-profile.html: HOST/DEVICE·앱 조건·첫 수집
3. events.html: 이벤트·stat·IPC·멀티플렉싱
4. record.html: 범위·빈도·기간·명령 조립기·-f/-c의 네 가지 예시
5. report.html: 가중치·Self/Children·flame graph
6. samples.html: 실제 원시 샘플·메타데이터·주소·호출 경로·집계
7. internals.html: perf_event_attr·PMU 인터럽트·바이트·링 버퍼·파일 구획
8. stacks.html: FP·DWARF CFI의 메모리 복원 예제·심볼·build ID
9. recipes.html: 앱·시작·네이티브·off-CPU·비교
10. reference.html: 진단·명령·용어·공식 자료

## 실제 기록의 근거

AOSP revision fc2494a2abd7ab21774d03deb09c1362bbb0bba8의 공개 testdata/perf_with_callchain_record.data를 읽었다. 기록의 메타데이터는 Pixel 2(walleye), Android 8.1.0, arm64, `simpleperf record -g sleep 1`이다. 최신 Android의 성능 기준이 아닌 데이터 구조 학습용 기록이다.

- fixture SHA-256: 52c7977133a076c45764fdd977ca0c049c430dfa2a5b5c37d35842bcd17afb85
- 원본 20,743바이트, 21개 SAMPLE, sum(period)=3,300,345
- 선택한 샘플 offset=5952, size=152, time=485616632496017, period=462873
- 같은 revision의 공식 macOS x86_64 prebuilt(1.build.12901534)로 dump, report-sample --show-callchain, report를 실행했다.
- assets/data/에는 해당 출력의 발췌, 전체 요약 보고서, 실제 원시 바이트와 21개 샘플 JSON을 보관한다. 출처와 수집기/리더 버전은 JSON에도 있다.
- tools/inspect_fixture.py는 원본을 내려받아 해시 확인 후 표본을 직접 해석한다. 바이너리와 수집 실행 파일 자체는 게시하지 않는다.
- 다른 교육용 숫자·그림·버퍼·메모리 복원 모형은 가상이라고 표시한다. 여기서 새 Android 기기의 수집 명령은 실행하지 않았다.

## 검증

- HTML 10개: 내부 링크·앵커, 중복 ID, 페이지별 noindex,nofollow, 검색 색인, 다운로드와 화면 코드 일치 검사.
- 실제 원시 바이트의 필드와 공식 dump 출력, report-sample 결과, report 총합·31.23%의 계산 일치 검사.
- 앱과 검색 스크립트 구문 검사. 공식 출처 19개 HTTP 200 확인.
- Chrome 데스크톱: 큰 그림·새 목차·실제 샘플 필드 도해·PERIOD 선택 설명·링 버퍼 포화(8개에서 추가 쓰기 1건 거절)를 확인했다.
- 브라우저 도구가 중간에 초기화되어 모바일·모든 상호작용의 화면 검증은 완료하지 못했다.

## 게시

https://kz-webhost.github.io/simpleperf-study/ 에 게시한다. 모든 공개 HTML과 생성기에 noindex,nofollow,noimageindex를 유지하고 배포 후 실제 응답을 확인한다. noindex는 접근 제어나 검색 미노출의 절대 보장이 아니다. 루트의 simpleperf-study/ 폴더 링크는 유지하며 세부 페이지 목록은 추가하지 않는다. 사용자 앱의 프로파일·바이너리·개인 환경 정보는 게시하지 않는다.

## 2026-12-15: -f / -c 예시 보강

record.html#frequency에 같은 instructions:u 이벤트에서 실행량이 바뀌는 비교 도해, 실행량·CPU 실행 시간 조작 모형, 대기 때문에 표본이 적어지는 예시, -e에 따른 -c 단위, 같은 앱의 두 수집 명령을 추가했다. 모든 새 수치는 교육용 이상적 모형이라고 표시한다. sampling-options.txt를 포함해 다운로드는 6개다.

AOSP 명령 문서의 실행 시간별 빈도 설명과 Linux perf_event_open의 sample_freq/sample_period를 대조했다. Chrome 데스크톱에서 400만→800만 명령어/실행 초 변경 시 추정 샘플 4/4→4/8, CPU 실행 0.25초 변경 시 1/2를 확인했다. Chrome 390×844에서 가로 스크롤 비교 SVG와 세로 배치 조작 도해를 확인했다. 새 Android 수집 명령은 여기서 실행하지 않았다.
