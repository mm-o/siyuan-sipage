# 思页 SiPage 2.0：思源的卡片桌面页签

思页为思源笔记增加一种页签类型。该页签不显示文档正文，而是一整块卡片桌面：壁纸作底，卡片按网格排布，可拖动、可缩放、可打开详情，也可插入普通文档作为可交互内容。

插件不修改思源本体，卸载后文档与数据保持原状。要求思源 **3.6.5** 及以上版本，当前版本 **2.0.6**。

仓库：<https://github.com/mm-o/siyuan-sipage> ｜ 更新日志：[CHANGELOG.md](https://github.com/mm-o/siyuan-sipage/blob/main/CHANGELOG.md)

![卡片桌面 · 浅色](https://cdn.jsdelivr.net/gh/mm-o/siyuan-sipage@main/docs/post/img/01-hero-light.webp)

![卡片桌面 · 深色](https://cdn.jsdelivr.net/gh/mm-o/siyuan-sipage@main/docs/post/img/02-hero-dark.webp)

## 主要能力

| 能力 | 说明 |
| --- | --- |
| 页签形态 | 桌面以页签形式存在，可与文档页签、分屏布局并存，支持固定到页签栏 |
| 入口 | 顶栏图标、命令面板「打开思页」、自定义快捷键、侧栏停靠，四种方式等效 |
| 卡片 | 20 种，同一张卡可放置多张，尺寸与数据各自独立 |
| 尺寸 | 网格驱动，单格边长 24–36px，卡片可在 2×2 至 16×16 格之间调整 |
| 详情 | 弹窗支持拖动、四角缩放、固定、全屏；固定后遮罩不再压暗，可同时打开多张 |
| 材质 | 液态玻璃、思源原生、Material 3 三套，仅替换材质与控件几何，布局与字号不变 |
| 壁纸 | 9 种来源，支持模糊与遮罩调节，收藏后写入工作空间 |
| 文档内嵌 | 以 HTML 块插入文档，随文档加载并保持可交互 |

## 桌面操作

**添加卡片**：右上角 ＋ 打开卡片库，选中一行后右栏显示该卡片的实际预览与已放张数，点击「添加到桌面」。也可在桌面右键菜单中打开卡片库。

**整理模式**：右上角网格按钮进入，桌面显示点阵网格与底部工具栏。拖动卡片本体调整位置，拖动四边圆点按整格调整尺寸；也可用方向键移动、Shift + 方向键缩放。Esc 或工具栏结束按钮退出。

**一键整理**：按当前卡片顺序进行二维补位，时间区域下方空两格起排，卡片之间与左右各留一格，装不下的行尾留空，不改变卡片尺寸。

**卡片菜单**：右键卡片可打开、刷新、移除，使用思源原生菜单。尺寸统一在整理模式中调整。

![整理模式](https://cdn.jsdelivr.net/gh/mm-o/siyuan-sipage@main/docs/post/img/03-arrange.webp)

## 20 种卡片

下列图示中，上半部分为同一张卡片在小、中、大三档尺寸下的显示效果，下半部分为点击卡片后的详情弹窗。

**时钟**：点阵与翻页两种形态，横向或纵向排列自动适配；详情为全屏翻页时钟。尺寸 3×3 至 16×16。

![时钟](https://cdn.jsdelivr.net/gh/mm-o/siyuan-sipage@main/docs/post/img/card-clock.webp)

**日历**：今日信息、月历与农历节气，格子上以圆点标记当天日程。详情为三栏：左侧黄历（节气、生肖、星座、月相、建除、宜忌），中间月历（年、月、节日切换），右侧日程、当天日记与习惯打卡。

![日历](https://cdn.jsdelivr.net/gh/mm-o/siyuan-sipage@main/docs/post/img/card-calendar.webp)

**每日英语**：一句英文与中文释义，卡片内可直接朗读。

![每日英语](https://cdn.jsdelivr.net/gh/mm-o/siyuan-sipage@main/docs/post/img/card-english.webp)

**每日一言**：每日一句，附壁纸底图。

![每日一言](https://cdn.jsdelivr.net/gh/mm-o/siyuan-sipage@main/docs/post/img/card-yiyan.webp)

**每日诗词**：一首古诗及作者朝代，点击切换；详情提供正文、译文与注释。

![每日诗词](https://cdn.jsdelivr.net/gh/mm-o/siyuan-sipage@main/docs/post/img/card-shici.webp)

**天气**：实时温度、体感、湿度、风速，含逐时与七日预报，背景随天气状况变化。详情支持城市搜索、按 IP 定位到区县、多地收藏与置顶。

![天气](https://cdn.jsdelivr.net/gh/mm-o/siyuan-sipage@main/docs/post/img/card-weather.webp)

**倒数日**：纪念日与目标日，按分类归档；详情为分类列表、事件卡片与新建三栏。

![倒数日](https://cdn.jsdelivr.net/gh/mm-o/siyuan-sipage@main/docs/post/img/card-countdown.webp)

**写作热力图**：一格一天，深浅为当天新增或修改的块数。详情展示全年数据与活跃天数、连续天数等统计。

![写作热力图](https://cdn.jsdelivr.net/gh/mm-o/siyuan-sipage@main/docs/post/img/card-heatmap.webp)

**番茄钟**：默认 25 分钟专注与 5 分钟休息，卡片内可直接开始与重置；详情可调整时长、提示音、震动，并查看当日记录。

![番茄钟](https://cdn.jsdelivr.net/gh/mm-o/siyuan-sipage@main/docs/post/img/card-pomodoro.webp)

**日记**：显示指定日期的块数、字数、待办与正文前几行。详情使用思源原生编辑器，左侧月历可切换日期；当天无日记时显示空态，点击后开始书写，不预先创建空文档。

![日记](https://cdn.jsdelivr.net/gh/mm-o/siyuan-sipage@main/docs/post/img/card-daily.webp)

**快速记录**：输入一行后回车，内容追加到当天日记末尾。格式支持纯文本、待办、时间戳；目标文档可改为任意文档，详情显示最近记录。

![快速记录](https://cdn.jsdelivr.net/gh/mm-o/siyuan-sipage@main/docs/post/img/card-quicknote.webp)

**日程备忘**：今天、本周、逾期、已完成、备忘五段，勾选即完成；无日期的条目进入收件箱。

![日程备忘](https://cdn.jsdelivr.net/gh/mm-o/siyuan-sipage@main/docs/post/img/card-memo.webp)

**文档统计**：文档数、字数、今日新建、近七日四项指标，拼图式排布。详情包含雷达图、笔记本旭日图、字数前五文档与笔记本明细。尺寸按 3 格一段调整。

![文档统计](https://cdn.jsdelivr.net/gh/mm-o/siyuan-sipage@main/docs/post/img/card-docstats.webp)

**快捷打开**：一格一个文档，点击在页签中打开。详情左侧为已添加文档，可拖动排序与删除；右侧可搜索或从最近文档中选择。

![快捷打开](https://cdn.jsdelivr.net/gh/mm-o/siyuan-sipage@main/docs/post/img/card-quickopen.webp)

**最近文档**：按更新时间排列最近 1–8 篇文档，点击直接打开；详情展开至 16 篇。

![最近文档](https://cdn.jsdelivr.net/gh/mm-o/siyuan-sipage@main/docs/post/img/card-recent.webp)

**快速搜索**：卡片内直接全文搜索，上下键选择、回车在页签打开。详情提供范围筛选（全部、标题、正文）与最近搜索记录。

![快速搜索](https://cdn.jsdelivr.net/gh/mm-o/siyuan-sipage@main/docs/post/img/card-quicksearch.webp)

**条件文档**：将一次查询固化为卡片。内置 11 套视图（7 天未更新、今天新建、今天修改、最近 7 天新建、没有标签、有待办、被引用最多等），也可自行编写只读 SELECT 语句。详情支持视图切换、SQL 编辑与恢复默认。

![条件文档](https://cdn.jsdelivr.net/gh/mm-o/siyuan-sipage@main/docs/post/img/card-condition.webp)

**快捷方式**：复用思源工具栏的常用动作（全局搜索、命令面板、日记、外观模式、前进后退、各类面板等），一格一个；同一动作可重复添加，详情按次移除。

![快捷方式](https://cdn.jsdelivr.net/gh/mm-o/siyuan-sipage@main/docs/post/img/card-shortcut.webp)

**思源块**：原样显示任意块或整篇文档块，表格、代码块、大纲均可。卡片表面覆盖透明点击层，点击任意位置进入详情，在详情中编辑。详情可修改块 ID，或按文档标题搜索。

![思源块](https://cdn.jsdelivr.net/gh/mm-o/siyuan-sipage@main/docs/post/img/card-block.webp)

**习惯打卡**：一行一个习惯，点击圆圈完成当天打卡；目标类型支持勾选、计数、时长。详情三栏：习惯列表、该习惯的月历（格子显示当天打卡量）、图标与目标设置。

![习惯打卡](https://cdn.jsdelivr.net/gh/mm-o/siyuan-sipage@main/docs/post/img/card-habit.webp)

## 卡片库与组件设置

右上角 ＋ 打开卡片库。选中一张卡片后，右栏显示该卡片的实际渲染预览、已放张数与「添加到桌面」按钮。

![卡片库](https://cdn.jsdelivr.net/gh/mm-o/siyuan-sipage@main/docs/post/img/06-library.webp)

组件设置整屏生效，全部卡片共用一套参数：

- 风格：液态玻璃（默认）、思源原生、Material 3
- 布局：单格边长 24–36px；卡片下方显示标题（显示卡片名与当前状态，绘制在卡片外，不占内容空间）
- 动效：入场开关、入场时长、逐块间隔、逐字间隔
- 卡片：圆角、玻璃模糊、玻璃不透明度、阴影、悬浮位移
- 弹窗：栏不透明度
- 壁纸：模糊、遮罩

每行滑轨双击可恢复默认值。

![组件设置](https://cdn.jsdelivr.net/gh/mm-o/siyuan-sipage@main/docs/post/img/05-settings-cards.webp)

## 壁纸

壁纸共 9 种来源：跟随思源、思源资源（笔记本 assets，可按文件名搜索）、思源头图（18 个分类）、必应每日、国内图源、Picsum、本地随机、纯色（24 色板）、图片链接。

收藏壁纸时，图片的真实字节会写入工作空间的 `data/public/siyuan-sipage/`，可通过 `/public/siyuan-sipage/<文件名>` 直接访问。

![壁纸设置](https://cdn.jsdelivr.net/gh/mm-o/siyuan-sipage@main/docs/post/img/04-settings-wallpaper.webp)

## 文档内嵌

在文档中将光标置于插入位置，命令面板选择「插入卡片」，卡片以 HTML 块插入文档，可编辑、撤销、复制粘贴，切换文档与刷新后自动重新挂载。也可直接编写：

```html
<div data-sipage-card="yiyan" data-size="2x2" style="height:320px"></div>
```

`data-sipage-card` 为卡片 id，`data-size` 支持 `1x1`、`1x2`、`2x1`、`2x2`、`2x4`、`4x2`。

![文档内嵌](https://cdn.jsdelivr.net/gh/mm-o/siyuan-sipage@main/docs/post/img/07-embed.webp)

## 数据与备份

| 内容 | 位置 |
| --- | --- |
| 插件本体 | `<工作空间>/data/plugins/siyuan-sipage/` |
| 卡片布局、外观、壁纸、天气、倒数日、习惯 | `<工作空间>/data/storage/petal/siyuan-sipage/` |
| 收藏的壁纸 | `<工作空间>/data/public/siyuan-sipage/` |

备份以上目录即可迁移；升级通过插件集市完成，布局与数据保留。

## 兼容性与限制

- 思源 3.6.5 及以上；桌面端完整支持，移动端可加载但为桌面布局，窄屏显示受限。
- 天气、每日诗词、每日英语、每日一言，以及必应、国内图源、Picsum 三类壁纸需要内核能够访问外网；Picsum 在国内通常需要代理。
- 收藏壁纸要求工作空间 `data/public` 可写。
- 浏览器方式打开思源时功能可用，思源自身会提示「仅支持 Chrome」，与插件无关。

## 安装

1. 思源 → 设置 → 集市 → 插件，搜索「**思页**」（SiPage）
2. 点击安装，并在同一面板中启用
3. 顶栏右侧出现思页图标，点击进入；也可在命令面板执行「打开思页」，或在设置 → 快捷键中自行绑定

## 许可

MIT。随包分发的第三方代码（Vue、Lucide、tyme4ts）及其许可见 `THIRD_PARTY_NOTICES.md`。

反馈与问题：<https://github.com/mm-o/siyuan-sipage/issues>
