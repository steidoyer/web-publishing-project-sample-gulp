# Web Publishing Project Sample with Gulp v4

# 파일 구조

- dist: 배포용 폴더
  - html: html 모아둔 폴더
    - pages: 페이지 모아둔 폴더
    - \_include: include되는 html 모아둔 폴더
    - assets: scss, css, image, js 등
    - index.html: 프로젝트 첫 페이지
- dev: 개발 시 확인 폴더 (폴더 구조는 dist 폴더와 같음)
- src: 실제 작업 폴더
  - index.html: 프로젝트 가이드 페이지
- doc: 기타 필요 문서 보관

# 작업 환경

- Node.js: `v14.18.1`
- Gulp CLI version: `v3.1.0`
- Gulp Local version: `v4.0.2`

# 실행 방법 (Windows, nvm)

1. node v.14.18.1 설치
   `$ nvm intall v14.18.1`

2. package 설치
   `$ npm ci`

3. gulp 동작 및 설치 확인
   `$ gulp -v`
   `bash: gulp: command not found`
   - gulp 명령이 동작하지 않는 경우, gulp-cli **전역** 설치
     gulp-cli 추가로 전역에 설치해서 모든 폴더에서 사용가능하게 함.
     gulp v4.0부터 gulp와 gulp-cli가 분리되서 gulp는 프로젝트별로 설치하고 gulp-cli만 전역에 따로 설치되어야 함.
     `$ npm install --global gulp-cli`
   - gulp-cli 전역으로 설치하게 되면 설치 수 gulp 명령 다시 확인해보기
     `$ gulp -v`

4. 실행
   `$ gulp (or gulp default)`
   `$ gulp build`
   `$ gulp [taskname]`

# 빌드

- js 파일 병합(concat) 후 난독화 uglify
- 병합할 때 **경로** 주의
  - 마커는 /dist 폴더 기준
  - `<script>` 태그는 현재 작성중인 **html 파일** 위치 기준
  - 병합 후 후처리로 경로 맞춰줌
    > 현재 `<script>` 내 경로는 js 병합 완료 후 문자열 치환으로 바뀌게 되어있음
    > .pipe(replace("/assets/js/", "../assets/js/")) // 후처리로 경로 교체

[예시 코드]

```html
<!-- build:js /assets/js/bundle.min.js -->
<script src="../assets/js/a.js"></script>
<script src="../assets/js/b.js"></script>
<!-- endbuild -->
```

- 현재 js 파일 병합을 제외하곤 css, image 파일 처리가 개발과 빌드에서 동일하게 이루어짐.

# 보완할 부분

- 개발, 빌드시 css, image 처리 다르게 하도록 변경
- 개발 중 파일이 삭제되었을 경우 dev 폴더에서도 반영되도록 (혹은 그냥 dev 폴더 삭제 task를 별도 생성)
- 웹퍼블리셔 간 협업을 위해 dev, build 산출물에 prettier 적용 (tab size 등)
