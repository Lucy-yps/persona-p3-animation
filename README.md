# 女神异闻录p3动画

在项目根目录运行 `npm start`，打开 [本地预览](http://127.0.0.1:4175/)。启动需要 Node.js 18 或更高版本，无需安装依赖。也可以用 `npm run dev -- --port 4180` 指定端口。

## 底部手牌

从左到右的三张手牌分别是「喜好」(`/p3`)、「作品」(`/p4`) 和「理念」(`/p5`)。点击或轻触手牌切换页面。键盘可用 Tab 或左右方向键选择，按 Enter 或空格出牌。Home 和 End 分别跳到第一张和最后一张。再次选择当前页会让牌轻弹，开启减少动态效果后页面之间使用短暂淡化。

[site/assets/cards/](site/assets/cards/) 中的 `fool-p3.png`、`fool-p4.png`、`fool-p5.png` 分别是「喜好」「作品」「理念」的愚者牌原图。蓝牌的倾角校正、各牌白边的裁切和底部题签都在 [hand.css](site/assets/cards/hand.css) 中设置。题签文字在 [site/index.html](site/index.html) 的 `nav.hand` 里，`fool-titles.woff2` 只包含这六个字，改成其他文字时会回退到系统字体。

[hand.js](site/assets/cards/hand.js) 顶部的三个时间值控制展开起点、铺满屏幕的时刻和揭开新页面的时长，单位为毫秒。飞出的牌沿用底部牌面，出牌时会提前准备目标页的素材。

「喜好」右上角的日期与时钟按访客本地时间更新。水波的四个周期在 [site/style.css](site/style.css) 的 `.lunar-tides` 中调整。周末的背景字为 WEEKEND，三角标中保留具体星期。

「理念」每次进入时都会播放通勤人群，背景已缓存时也会显示约 1.1 秒。时长由 [site/app.js](site/app.js) 的 `enterScene` 控制。系统开启减少动态效果时，日历水波静止，通勤人群不播放。

## 作品频道 · MY WORKS

直接打开 [作品页](http://127.0.0.1:4175/p4) 或打出「作品」手牌时会播放约 6.8 秒的片头。点击画面、轻触屏幕或按 Esc 可跳过。点击页头小电视可重播。浏览器前进、后退和系统开启减少动态效果时直接显示作品页。

片头的镜头、蝴蝶轨迹和电视回弹时间在 [intro.js](site/assets/p4/intro.js) 中。片头与页头共用 [television.js](site/assets/p4/television.js) 中的电视和英文标题图形。

在 [site/assets/p4/works-data.js](site/assets/p4/works-data.js) 维护 `/p4` 的全部奖项和项目。保存后刷新网页即可看到更新。

- `awards` 中的 `title` 是奖项名称。`year`、`competition`、`project`、`contribution` 分别填写年份、赛事全称、获奖项目和个人贡献，留空的字段会隐藏。
- 证书图片放进 `site/assets/p4/certificates/`，把 `certificate` 填为类似 `/assets/p4/certificates/aic.jpg` 的路径，访客可点「查看证书」打开原图。
- `projects` 按数组顺序自动编号。用真实项目替换示例时，删除该条的 `placeholder: true`。用 `name`、`description`、`contribution` 填写项目名、简介与个人贡献，技术栈 `technologies` 使用字符串数组。
- `githubUrl` 和 `demoUrl` 分别填写仓库、演示的完整网址。两项单独控制「查看 GitHub」「在线演示」的显示。
- 项目截图放进 `site/assets/p4/screenshots/`，在 `screenshot` 填类似 `/assets/p4/screenshots/clock.png` 的路径。未提供截图的真实项目会显示电视测试色条。

桌面点击频道、旋钮或上下选台键切换预览。手机点击频道展开，再点一次折叠。键盘聚焦频道后可用 ↑、↓、Home、End 选台，Enter 或空格确认，手机布局下按 Esc 可折叠。系统开启减少动态效果后会立即切换内容。

## 更换人物或文字

P3 和 P5 的文字在 [site/scenes.js](site/scenes.js) 中。`title`、`subtitle`、`body` 支持换行，留空即可隐藏。

P5 使用[红黑街景](site/assets/p5/street.png)作为整屏背景，不加载前景人物。中央剪贴字的正文放在 `p5.body`，每行的红字由 `p5.redLetters` 指定。当前按七行、每行约十一字排版，字号、行距和日历留白在 [clippings.css](site/assets/p5/clippings.css) 中调整。

[P5 桌面预览](evidence/trilogy/desktop/p5.png) · [P5 手机预览](evidence/trilogy/mobile/p5.png)

P3 的五个二级页面在同一文件的 `p3.categories` 中维护。修改对应的 `list` 即可增删或重排条目，序号自动生成。英文标题可以直接写成字符串，其他语言可写成 `{ title: '雪国', lang: 'ja' }`。音乐列表保存了[原歌单](https://music.163.com/playlist?id=18524757333)的曲名和顺序，歌单变动后需手动更新。

| 页面 | 素材目录 | 预览轮廓的造型参考 |
| --- | --- | --- |
| /p3 | site/assets/p3/ | [P3 Reload](https://asia.sega.com/p3r/cht/) |

把透明立绘放在 `site/assets/p3/hero.webp`，将 P3 的 `image` 填为 `/assets/p3/hero.webp`。角色视频可以放在同一目录，并把 `video` 填为对应路径。视频优先播放，静音循环。系统开启减少动态效果时显示立绘。

## 构图与验收

P3 默认使用官网桌面和手机各自的倒立入水镜头。约六秒的开场片播完后接水面循环，开启减少动态效果时直接显示水中的倒立定帧。三组路径分别在 `p3.waterSequence.desktop` 与 `p3.waterSequence.mobile` 的 `intro`、`loop`、`still` 中。填写自定义 `p3.image` 或 `p3.video` 后会切回可独立替换的人物图层。

背景绘制在 `site/poster.js`，人物裁切、前景、入场时序以及手机断点在 `site/style.css`。桌面与手机实测截图分别保存在 `evidence/trilogy/desktop/` 与 `evidence/trilogy/mobile/`。

启动预览后可以用 Node.js 22+ 与 Microsoft Edge 重跑浏览器验收。其他 Chromium 浏览器可通过 `BROWSER` 环境变量指定可执行文件。

```sh
node qa/trilogy.mjs desktop
node qa/trilogy.mjs mobile
```
