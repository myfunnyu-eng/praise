# 칭찬오름밭

학급 칭찬 관리 웹앱입니다. 화면 파일은 GitHub Pages로 보여 주고, 데이터와 로그인은 Firebase(`praise-class2`)를 사용합니다.

## 파일 구성
| 파일 | 역할 |
|---|---|
| index.html | 수업 화면 전체 (칭찬, 타이머, 설정 등) |
| data.html | 데이터 관리 (백업, 가져오기) |
| firebase-adapter.js | Firebase 저장·불러오기·실시간 동기화 |
| firebase-config.js | Firebase 연결 정보 (공개용 웹 설정, 비밀 아님) |
| manifest.json, icon-*.png | 바탕화면 바로가기(PWA) |

## 주의
- 학생 데이터와 백업 파일(.json)은 이 저장소에 올리지 않습니다 (Firebase에만 저장).
- 데이터 보호는 Firebase 보안 규칙(선생님 이메일 허용)이 맡습니다.
- 새 주소에서 로그인하려면 Firebase 콘솔 → Authentication → 설정 → 승인된 도메인에 `myfunnyu-eng.github.io`가 있어야 합니다.
