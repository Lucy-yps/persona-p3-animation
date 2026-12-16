# 女神异闻录p3动画

在项目根目录运行 `npm start`，打开 [本地预览](http://127.0.0.1:4175/)。启动需要 Node.js 18 或更高版本，无需安装依赖。也可以用 `npm run dev -- --port 4180` 指定端口。

## 底部手牌

从左到右的三张手牌分别是「喜好」(`/p3`)、「作品」(`/p4`) 和「理念」(`/p5`)。点击或轻触手牌切换页面。键盘可用 Tab 或左右方向键选择，按 Enter 或空格出牌。Home 和 End 分别跳到第一张和最后一张。再次选择当前页会让牌轻弹，开启减少动态效果后页面之间使用短暂淡化。

[site/assets/cards/](site/assets/cards/) 中的三张 SVG 是牌面。`hand.css` 定义布局与全屏图案，`hand.js` 顶部的三个时间值控制展开起点、铺满屏幕的时刻和揭开新页面的时长，单位为毫秒。直接打开页面保留原有加载画面，出牌时会提前准备目标页的素材。

## 更换人物或文字

三页共用 [site/scenes.js](site/scenes.js)。各页的 `title`、`subtitle`、`body` 支持换行，留空即可隐藏。

P5 使用[红黑街景](site/assets/p5/street.png)作为整屏背景，不加载前景人物。中央剪贴字的正文放在 `p5.body`，每行的红字由 `p5.redLetters` 指定。当前按七行、每行约十一字排版，字号、行距和日历留白在 [clippings.css](site/assets/p5/clippings.css) 中调整。

[P5 桌面预览](evidence/trilogy/desktop/p5.png) · [P5 手机预览](evidence/trilogy/mobile/p5.png)

P3 的五个二级页面在同一文件的 `p3.categories` 中维护。修改对应的 `list` 即可增删或重排条目，序号自动生成。英文标题可以直接写成字符串，其他语言可写成 `{ title: '雪国', lang: 'ja' }`。音乐列表保存了[原歌单](https://music.163.com/playlist?id=18524757333)的曲名和顺序，歌单变动后需手动更新。

| 页面 | 素材目录 | 预览轮廓的造型参考 |
| --- | --- | --- |
| /p3 | site/assets/p3/ | [P3 Reload](https://asia.sega.com/p3r/cht/) |
| /p4 | site/assets/p4/ | [鸣上悠角色页](https://p-atlus.jp/p4d/character/character01.html) |

P3 和 P4 支持更换人物。例如，把透明立绘放在 `site/assets/p4/hero.webp`，将 p4 的 `image` 填为 `/assets/p4/hero.webp`。角色视频可以放在同一目录，并把 `video` 填为对应路径。视频优先播放，静音循环。系统开启减少动态效果时显示立绘。P4 默认使用 `silhouette.webp`。

## 构图与验收

P3 默认使用官网桌面和手机各自的倒立入水镜头。约六秒的开场片播完后接水面循环，开启减少动态效果时直接显示水中的倒立定帧。三组路径分别在 `p3.waterSequence.desktop` 与 `p3.waterSequence.mobile` 的 `intro`、`loop`、`still` 中。填写自定义 `p3.image` 或 `p3.video` 后会切回可独立替换的人物图层。

背景绘制在 `site/poster.js`，人物裁切、前景、入场时序以及手机断点在 `site/style.css`。桌面与手机实测截图分别保存在 `evidence/trilogy/desktop/` 与 `evidence/trilogy/mobile/`。

启动预览后可以用 Node.js 22+ 与 Microsoft Edge 重跑浏览器验收。其他 Chromium 浏览器可通过 `BROWSER` 环境变量指定可执行文件。

```sh
node qa/trilogy.mjs desktop
node qa/trilogy.mjs mobile
```
