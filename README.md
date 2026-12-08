# 女神异闻录p3动画

在项目根目录运行 `npm start`，打开 [本地预览](http://127.0.0.1:4175/)。启动需要 Node.js 18 或更高版本，无需安装依赖。也可以用 `npm run dev -- --port 4180` 指定端口。

## 更换人物或文字

三页共用 [site/scenes.js](site/scenes.js)。每一页的 `title`、`subtitle`、`body` 默认都是空字符串。填写其中任意一项后，该项会出现在桌面的左侧留白或手机的顶部留白。支持换行。

| 页面 | 素材目录 | 预览轮廓的造型参考 |
| --- | --- | --- |
| /p3 | site/assets/p3/ | [P3 Reload](https://asia.sega.com/p3r/cht/) |
| /p4 | site/assets/p4/ | [鸣上悠角色页](https://p-atlus.jp/p4d/character/character01.html) |
| /p5 | site/assets/p5/ | [P5 Royal](https://persona.atlus.com/p5r/) |

例如，把透明立绘放在 `site/assets/p4/hero.webp`，将 p4 的 `image` 填为 `/assets/p4/hero.webp`。角色视频可以放在同一目录，并把 `video` 填为对应路径。视频优先播放，静音循环。系统开启减少动态效果时显示立绘。两项均为空，或自定义素材无法载入时，使用该页的 `silhouette.webp`。透明背景素材能保留独立绘制的后景。

## 构图与验收

P3 默认使用官网桌面和手机各自的倒立入水镜头。约六秒的开场片播完后接水面循环，开启减少动态效果时直接显示水中的倒立定帧。三组路径分别在 `p3.waterSequence.desktop` 与 `p3.waterSequence.mobile` 的 `intro`、`loop`、`still` 中。填写自定义 `p3.image` 或 `p3.video` 后会切回可独立替换的人物图层。

背景绘制在 `site/poster.js`，人物裁切、前景、入场时序以及手机断点在 `site/style.css`。桌面与手机实测截图分别保存在 `evidence/trilogy/desktop/` 与 `evidence/trilogy/mobile/`。

启动预览后可以用 Node.js 22+ 与 Microsoft Edge 重跑浏览器验收。其他 Chromium 浏览器可通过 `BROWSER` 环境变量指定可执行文件。

```sh
node qa/trilogy.mjs desktop
node qa/trilogy.mjs mobile
```
