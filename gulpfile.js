"use strict";

const gulp = require("gulp");
const postcss = require("gulp-postcss");
const babel = require("gulp-babel");
const sass = require("gulp-sass");
const sourcemaps = require("gulp-sourcemaps");
const useref = require("gulp-useref");
const bs = require("browser-sync").create();
const cache = require("gulp-cache");
const uglify = require("gulp-uglify");
const gulpIf = require("gulp-if");
const cssnano = require("cssnano");
const imagemin = require("gulp-imagemin");
const fileinclude = require("gulp-file-include");
const del = require("del");
const autoprefixer = require("autoprefixer");
const doiuse = require("doiuse");
const notify = require("gulp-notify");
const newer = require("gulp-newer");
const postcssPresetEnv = require("postcss-preset-env");
const replace = require("gulp-replace");

// ============================================================
// # 환경설정
// ============================================================
const config = {
  es6: false,
  doiuse: {
    browsers: ["ie >= 11"],
    ignore: [
      "css-resize",
      "css-appearance",
      "outline",
      "calc",
      "rem",
      "flexbox",
      "transforms3d",
      "css-filters",
      "pointer-events",
      "pointer",
      "css-initial-value",
      "object-fit",
      "text-size-adjust",
      "viewport-units",
      "css-unset-value",
    ],
    ignoreFiles: [""],
  },
  isProd: false,
};

const baseDir = "src";
const devDir = "dev";
const distDir = "dist";
const paths = {
  scss: {
    src: baseDir + "/assets/scss/**/*.scss",
    dest: devDir + "/assets/css",
  },
  html: {
    src: [
      baseDir + "/html/**/*.html", // 프로젝트 html 산출물
      baseDir + "/index.html", // 프로젝트 가이드 페이지
      "!" + baseDir + "/html/**/_include/**/*.html", // _include 폴더 제외
    ],
    dest: devDir,
  },
  font: {
    src: baseDir + "/assets/font/**/*",
    dest: devDir + "/assets/font",
  },
  js: {
    src: baseDir + "/assets/js/**/*.js",
    dest: devDir + "/assets/js",
  },
  css: {
    src: baseDir + "/assets/css/**/*.css",
    dest: devDir + "/assets/css",
  },
  video: {
    src: baseDir + "/assets/videos/**/*.+(mp4|avi|mkv|wmv|mov)",
    dest: devDir + "/assets/video",
  },
  image: {
    src: baseDir + "/assets/image/**/*.+(png|jpg|jpeg|gif|svg|ico)",
    dest: devDir + "/assets/image",
  },
  include: {
    src: baseDir + "/html/_include/**",
  },
};

const setProd = (done) => {
  config.isProd = true; // dev 상태에서 build 상태로 전환

  // 명시적으로 경로 업데이트
  paths.html.dest = distDir;
  paths.scss.dest = distDir + "/assets/css";
  paths.js.dest = distDir + "/assets/js";
  paths.image.dest = distDir + "/assets/image";
  paths.font.dest = distDir + "/assets/font";
  paths.video.dest = distDir + "/assets/video";
  done();
};

// ============================================================
// # 작업 (Tasks)
// ============================================================
// browser-sync 로컬 서버 실행
const browserSync = (done) => {
  bs.init({
    server: {
      baseDir: devDir,
    },
  });
};

//  scss 컴파일
const scss = () => {
  let isError = false;
  const cssPlugins = [
    postcssPresetEnv({
      stage: 3,
      features: {
        "nesting-rules": true,
      },
      autoprefixer: false,
    }),
    autoprefixer(),
    cssnano({
      preset: [
        "default",
        {
          discardComments: { removeAll: true },
          normalizeWhitespace: true,
          minifyFontValues: true,
          minifyGradients: true,
          mergeRules: true,
          discardDuplicates: true,
          discardEmpty: true,
          reduceIdents: false,
          zindex: false,
          mergeIdents: false,
        },
      ],
    }),
  ];
  return gulp
    .src(paths.scss.src)
    .pipe(sourcemaps.init())
    .pipe(
      sass({
        outputStyle: "expanded",
        precision: 8,
        includePaths: ["src/scss"],
        quietDeps: true,
      }).on("error", sass.logError),
    )
    .pipe(postcss(cssPlugins))
    .pipe(sourcemaps.write("./maps"))
    .pipe(gulp.dest(paths.scss.dest))
    .pipe(bs.stream());
};

// html 파일 include
const html = () => {
  return gulp
    .src(paths.html.src, {
      base: baseDir,
    })
    .pipe(
      fileinclude({
        prefix: "@@",
        basepath: "@file",
      }).on("error", function (error) {
        notify.onError({
          title: "HTML include ERROR",
          message: "<%=error.message%>",
        });
        this.emit("end"); // 파이프라인 중단 방지
      }),
    )
    .pipe(gulp.dest(paths.html.dest))
    .pipe(bs.reload({ stream: true }));
};

// js 컴파일
const js = () => {
  return gulp
    .src(paths.js.src)
    .pipe(newer(paths.js.dest))
    .pipe(
      gulpIf(
        config.es6,
        babel({
          presets: ["@babel/preset-env"],
          retainLines: false,
          comments: false,
          compact: false,
          minified: false,
        }).on("error", function (error) {
          notify.onError({
            title: "JavaScript transpile ERROR",
            message: "<%=error.message%>",
          });
          this.emit("end"); // 파이프라인 중단 방지
        }),
      ),
    )
    .pipe(gulp.dest(paths.js.dest))
    .pipe(bs.reload({ stream: true }));
};

// 파일 변경 감지
const watchFiles = () => {
  gulp.watch(paths.scss.src, scss);
  gulp.watch(paths.html.src, html);
  gulp.watch(paths.include.src, html);
  gulp.watch(paths.js.src, js);
};

// ============================================================
// # 빌드 (Build)
// ============================================================
// js 파일 병합, 난독화, 압축
// js 파일 병합 후 생성된 파일과 html <script>의 경로가 안맞아서 후처리로 경로 바꿔줌
const jsOptimization = () => {
  return gulp
    .src(distDir + "/**/*.html", { base: distDir })
    .pipe(useref({ searchPath: baseDir + "/html" }))
    .pipe(replace("/assets/js/", "../assets/js/")) // 후처리로 경로 교체
    .pipe(gulpIf("*.js", uglify()))
    .pipe(gulp.dest(paths.html.dest));
};

// image 최적화 및 이동
const image = () => {
  return gulp
    .src(paths.image.src)
    .pipe(
      imagemin([
        imagemin.gifsicle({
          interlaced: true,
          optimizationLevel: 3,
        }),
        imagemin.mozjpeg({
          quality: 80,
          progressive: true,
        }),
        imagemin.optipng({
          optimizationLevel: 6,
        }),
        imagemin.svgo({
          plugins: [
            { name: "removeViewBox", active: false },
            { name: "removeComments", active: true },
            { name: "removeMetadata", active: true },
            { name: "removeTitle", active: true },
            { name: "cleanupIDs", active: true },
            { name: "removeEmptyAttrs", active: true },
            { name: "removeHiddenElems", active: false },
          ],
        }),
      ]),
    )
    .pipe(gulp.dest(paths.image.dest));
};

// font 파일 이동
const font = () => {
  return gulp
    .src(paths.font.src)
    .pipe(newer(paths.font.dest))
    .pipe(gulp.dest(paths.font.dest));
};

// video 파일 이동
const video = () => {
  return gulp.src(paths.video.src).pipe(gulp.dest(paths.video.dest));
};

// dist 폴더 제거
const clean = () => del([distDir]);

// ============================================================
// 실행
// ============================================================
// $ gulp default
const serve = gulp.series(
  gulp.parallel(browserSync, scss, html, js, watchFiles),
);

// $ gulp build
const build = gulp.series(
  setProd,
  clean,
  scss,
  html,
  gulp.parallel(image, font, video),
  jsOptimization,
);

// ES Modules 방식
exports.default = serve;
exports.clean = clean;
exports.build = build;
