# 🌱 칭찬오름밭 — 내 앱으로 설치하기 (설치 안내서)

학생들이 칭찬과 미션을 체크하며 함께 키워 가는 학급 칭찬 관리 웹앱이에요. 칭찬, 타이머, 학년도 보관함이 들어 있어요.

이 안내서를 따라 하면 **완전히 내 것인 앱**이 생겨요.

- 앱 주소: `https://내아이디.github.io/praise/`
- 데이터: **내 Firebase**에만 저장돼요. 원래 만든 사람도 볼 수 없어요.
- 수정: 내 GitHub에 있으니 내가(또는 내 Claude가) 마음대로 고칠 수 있어요.

> 준비물: 구글 계정, GitHub 계정(무료), PC 크롬 브라우저. 처음 한 번만 하면 되고 20분쯤 걸려요.
> 전부 무료 범위에서 쓸 수 있어요.

### 데이터는 이렇게 나뉘어요 (먼저 읽어 주세요)

- 이 앱은 **한 Firebase = 한 학급**이에요. 학생, 칭찬 기록, 설정이 모두 한곳에 저장돼요.
- 보안 규칙에 이메일을 여러 개 적으면, 그 계정들은 모두 **같은 반 자료**를 봐요. 학교 PC는 학교 계정, 집은 개인 계정으로 써도 이어져요.
- 학생은 로그인하지 않아요. 선생님이 로그인한 교실 화면에서 학생들이 직접 체크해요.
- 다른 반 선생님과 **따로** 쓰려면, 그 선생님이 이 안내서대로 **자기 앱을 따로 설치**해야 해요. 내 앱에 그 선생님 이메일을 추가하면 우리 반 자료를 함께 보고 고칠 수 있게 돼요.

---

## 1단계. GitHub에 내 복사본 만들기 (Fork)

1. https://github.com 에 로그인해요. 계정이 없으면 가입부터 해요.
2. 이 저장소 페이지 오른쪽 위의 **Fork** 버튼을 눌러요.
3. **Create fork**를 누르면 `내아이디/praise` 저장소가 생겨요.

## 2단계. Firebase 프로젝트 만들기

1. https://console.firebase.google.com 에 구글 계정으로 들어가요.
2. **프로젝트 만들기**를 눌러 이름을 정해요(예: `my-praise`). Google 애널리틱스는 꺼도 돼요.
3. 프로젝트가 만들어지면 다음 네 가지를 설정해요.

### 2-1. 구글 로그인 켜기
- 왼쪽 메뉴 **빌드 → Authentication → 시작하기**를 눌러요.
- **로그인 방법** 탭에서 **Google**을 고르고 **사용 설정**을 켜요. 지원 이메일은 내 이메일로 하고 **저장**해요.

### 2-2. 데이터베이스(Firestore) 만들기
- 왼쪽 메뉴 **빌드 → Firestore Database → 데이터베이스 만들기**를 눌러요.
- 위치는 **asia-northeast3 (서울)**을 추천해요. 위치는 나중에 바꿀 수 없어요.
- **프로덕션 모드**로 시작해요.

### 2-3. 보안 규칙 넣기 (아주 중요)
- Firestore Database → **규칙** 탭의 내용을 모두 지우고 아래를 붙여 넣어요.
- `내이메일@gmail.com`을 **내 구글 이메일(소문자)**로 바꿔요.
  계정을 여러 개 쓰려면 `['a@gmail.com', 'b@school.kr']`처럼 쉼표로 이어 적어요.
- **게시**를 눌러요.

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // ✏️ 이 학급을 관리할 선생님 이메일 (소문자, 여러 개 가능)
    function TEACHERS() { return ['내이메일@gmail.com']; }

    // 등록된 선생님 계정만 우리 반 자료를 읽고 쓸 수 있어요
    match /classroom/{document=**} {
      allow read, write: if request.auth != null
        && request.auth.token.email_verified == true
        && request.auth.token.email in TEACHERS();
    }
  }
}
```

### 2-4. 웹 앱 등록하고 설정값 복사하기
- 왼쪽 위 **톱니바퀴(⚙️) → 프로젝트 설정**으로 가요.
- 아래쪽 **내 앱**에서 **웹(`</>`) 아이콘**을 눌러요. 앱 닉네임을 아무거나 넣고 **앱 등록**을 눌러요. Hosting 체크는 하지 않아요.
- 화면에 나오는 `firebaseConfig = { apiKey: ..., ... }` 값을 메모장에 복사해 두어요.

## 3단계. `firebase-config.js`에 내 설정값 넣기

1. GitHub의 `내아이디/praise` 저장소에서 `v2` 폴더의 `firebase-config.js` 파일을 누르고, 오른쪽 위 **연필(✏️) 아이콘**을 눌러요.
2. 6개 값을 2-4에서 복사한 **내 값으로 모두 바꿔요.** 따옴표(`"`)와 쉼표는 그대로 둬요.
   ```js
   window.FIREBASE_CONFIG = {
     "apiKey": "내 apiKey",
     "authDomain": "내프로젝트.firebaseapp.com",
     "projectId": "내프로젝트",
     "storageBucket": "내프로젝트.firebasestorage.app",
     "messagingSenderId": "숫자",
     "appId": "1:숫자:web:..."
   };
   ```
3. 아래 **Commit changes**를 눌러 저장해요.

> Firebase 웹 설정값은 원래 공개용이라 GitHub에 올라가도 괜찮아요. 내 데이터는 보안 규칙이 지켜요.

## 4단계. 앱 주소 열기 (GitHub Pages)

1. `내아이디/praise` 저장소에서 **Settings → Pages**로 가요.
2. **Source**는 `Deploy from a branch`로 두고, Branch는 `main` / `/ (root)`를 골라 **Save**를 눌러요.
3. 1~2분 뒤 위쪽에 `https://내아이디.github.io/praise/` 주소가 나와요.

## 5단계. 내 앱 주소를 Firebase에 허락하기

- Firebase 콘솔 **Authentication → 설정 → 승인된 도메인 → 도메인 추가**를 눌러요.
- `내아이디.github.io`를 추가해요. `https://`나 `/praise`는 빼고 적어요.

## 6단계. 처음 로그인하고 우리 반 만들기

1. 크롬에서 `https://내아이디.github.io/praise/`를 열고 **Google 계정으로 로그인**을 눌러요.
   카카오톡 같은 앱 안의 브라우저에서는 구글 로그인이 안 돼요. 꼭 크롬이나 사파리로 열어요.
2. 설정에서 학생 이름을 넣고 칭찬 항목을 정해요.
3. 교실 TV나 전자칠판에 띄워 두면 학생들이 직접 체크할 수 있어요. 바탕화면 바로가기(앱 설치)도 만들 수 있어요.
4. **데이터 관리**(`data.html`)에서 백업 파일을 받아 두세요. 백업 파일에는 학생 이름이 들어 있으니 안전한 곳에 보관해요.

---

## 자주 나오는 문제

| 화면에 나온 말 | 해결 방법 |
|---|---|
| 사용할 수 없는 계정입니다 | 2-3 보안 규칙의 이메일이 로그인한 계정과 같은지(소문자) 확인하고 **게시**를 눌렀는지 확인해요 |
| 로그인 창이 안 뜨거나 바로 닫혀요 | 5단계(승인된 도메인)와 2-1단계(Google 사용 설정)를 확인해요 |
| 연결할 수 없습니다 | 인터넷 연결을 확인해요. 학교 인터넷이 Firebase를 막는 경우도 있어요 |
| 저장된 설정이 없습니다 | 데이터 관리 화면에서 백업 파일을 복원해요 |

## 파일 구성

| 파일 | 역할 |
|---|---|
| index.html, data.html | `v2` 폴더의 앱으로 넘겨 주는 화면 |
| v2/index.html, v2/v2.js | 수업 화면 전체 (칭찬, 타이머, 설정 등) |
| v2/data.html | 데이터 관리 (백업, 가져오기) |
| v2/firebase-adapter.js | Firebase 저장·불러오기·실시간 동기화 |
| v2/firebase-config.js | Firebase 연결 정보 (공개용 웹 설정, 비밀 아님) ← 이 파일만 내 값으로 고쳐요 |
| manifest.json, icon-*.png | 바탕화면 바로가기(PWA) |

- 학생 데이터와 백업 파일(.json)은 저장소에 올리지 마세요. 자료는 Firebase에만 저장돼요.

## 내 앱 고치기 (Claude에게 맡기기)

Claude Code(Claude 데스크톱 앱의 Code 탭)에서 이렇게 말하면 Claude가 고치고 배포까지 해 줘요.

> `github.com/내아이디/praise` 앱에서 ○○을 이렇게 바꿔 줘. 고친 다음 main에 올려서 배포해 줘.

- 처음 한 번은 GitHub 로그인 창이 뜨니 직접 로그인해 주세요.
- 고친 내용은 1~2분 뒤 내 앱 주소에 반영돼요. 열어 둔 화면은 `Ctrl` + `F5`로 새로고침해요.
- 원래 저장소에 새 기능이 생기면, 내 저장소 페이지의 **Sync fork** 버튼으로 가져올 수 있어요.
  이때 `firebase-config.js`는 내 값이 유지되는지 꼭 확인하세요.
