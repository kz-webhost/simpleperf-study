# simpleperf 관측 노트

Android simpleperf의 원리와 사용법을 배우는 9개 페이지의 한국어 HTML 문서. 왼쪽 학습 목차, 장내 목차, 검색, 코드 복사, 읽음 기록, 8개 해설 퀴즈와 6개 조작형 실험을 제공한다.

## 보기

```sh
python3 -m http.server 8767 --bind 127.0.0.1
```

index.html을 직접 열어도 본문을 읽을 수 있다. 빌드·패키지·외부 폰트·외부 런타임·분석 서비스가 필요 없다. 읽음 기록은 브라우저 localStorage에만 저장한다. 모든 페이지의 본문과 링크는 정적 HTML에 있고 JS가 없을 때 퀴즈 정답도 제공한다.

## 구성과 수정

- index.html: 개념·샘플링 실험·학습 경로
- first-profile.html: HOST/DEVICE·앱 조건·첫 수집
- internals.html: perf_event_open·PMU·버퍼
- events.html: 이벤트·stat·IPC·멀티플렉싱
- record.html: 대상·빈도·기간·명령 조립기
- stacks.html: FP·DWARF·심볼·build ID
- report.html: 이벤트 가중치·Self/Children·flame graph
- recipes.html: 앱·시작·네이티브·off-CPU·비교
- reference.html: 진단·명령·용어·공식 자료
- examples/: 실행 전에 환경을 확인할 명령 텍스트 4개와 측정 양식 1개
- tools/build.py: 콘텐츠 원본·HTML 및 색인 생성
- assets/: 스타일·브라우저 상호작용
- sources.json: 공식 출처와 AOSP 기준 revision

```sh
python3 tools/build.py
python3 tools/check.py
```

## 근거와 검증 범위

AOSP main의 revision fc2494a2abd7ab21774d03deb09c1362bbb0bba8 및 Android/Linux 공식 자료를 2026-12-14 확인했다. NDK·기기 내장 도구의 버전별 차이는 각 도구 도움말로 확인한다. 샘플 수를 함수 호출 횟수나 전체 응답 지연으로 취급하지 않는다. cpu-cycles와 시간 이벤트, on-CPU와 off-CPU, Self와 누적 비용을 구분한다.

이 제작 환경에서는 실제 Android 기기에서 수집·보고 명령을 실행 검증하지 않았다. 모든 웹 도표·표본 숫자는 직접 만든 교육용 자료다. 브라우저 실험은 PMU·커널·스택 unwinder를 실행하는 시뮬레이터가 아니다.

## 게시 정책

https://kz-webhost.github.io/simpleperf-study/ 에 게시한다. 모든 HTML에 noindex,nofollow,noimageindex를 유지하고 실제 배포 응답을 확인한다. 이 설정은 접근 제어나 검색 미노출의 절대 보장이 아니다. 루트에는 simpleperf-study/ 폴더 링크 하나만 추가한다. 실제 perf.data·수집 바이너리·소스 코드·개인 환경 설정은 게시하지 않는다.

## 검증 기록

- 정적 문서: HTML 9개, 내부 링크·앵커 224개, 중복 ID, 페이지별 noindex,nofollow, 검색 색인, 다운로드 5개와 화면 코드의 일치 확인.
- app.js와 검색 색인의 JavaScript 구문 검사 통과.
- 공식 출처 12개 HTTP 200 확인.
- 실제 Chrome: 데스크톱 첫 화면과 SVG 도해, 샘플링 시작 위치 변경(parse 표본 0개), 수집 파이프라인 단계 변경, IPC 입력 변경(50M/100M=0.50), 네이티브 PID 및 FP 방식 명령 조립을 확인.
- 브라우저 점검 도구 연결이 중간에 초기화되어 전체 모바일·모든 실험의 최종 UI 검증을 완료하지는 못했다. 실제 Android 기기에서의 수집·보고 명령은 검증하지 않았다.
