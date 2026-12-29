# 重力水渠 · Gravity Waterway

一个三关递进、无随机数的 Canvas 2D 原创物理解谜游戏开发题，ClawHunt #16367。交付是一题，包含起始工程、可玩参考成品、可执行验收和 Agent 试玩 rubric。运行完全离线，除机器自带软件外无需安装 npm 依赖。

## 运行方法
推荐：Python 3.10+、Node 24 LTS（代码也兼容 Node 20+）、现代 Chromium/Chrome 或 Firefox（ES modules、Canvas 2D、ResizeObserver、CSS Grid），一切可本地使用。

先把压缩包解压，终端进入包含本 README 和 package.json 的目录：

```sh
python3 -m http.server 8000
```

- 参考成品：<http://localhost:8000/reference/index.html>
- 起始工程：<http://localhost:8000/starter/index.html>
- 停止：终端 Ctrl+C。Windows 如使用 Python Launcher，可运行 `py -m http.server 8000`。
- ES module 需要从 HTTP 服务器加载，不建议双击 file:// HTML。
- 如果 8000 被占用，可换为 8001 等空闲端口，并同步修改浏览器 URL。

根地址也会跳转至完整参考成品。

另开终端，在同目录执行：

```sh
node --test tests/*.test.mjs
```

无须 `npm install`。Node 检查真实游戏模块，并穷举所有 75 个合法配置；每关一个可由实际碰撞、传感器、出口推理得出的唯一解。原始验收见 **task.md**；编号映射见 **ACCEPTANCE_MATRIX.md**；人工/Agent 试玩见 **playtest.md**。

## 玩家操作
1. 读关卡目标，先看弹珠、导流板、编号圆形检测器、出口位置。正角下坡向右，负角下坡向左。注意弹珠离开板后的惯性和重力。
2. 点击导流板旁三档角度按钮，或点板选择后使用方向键切换三档。打开正确出口。
3. 点击「拉开滑闸 · 放球」释放唯一弹珠。此时编辑与重复放球禁用。
4. 看到顺序检测器点亮、球通过正确出口才算通关。失败会说明原因；「重试本布局」保留所设角度与闸门，「全部复位」返回该关默认值。
5. 通关后点下一关，或随时在准备/结算态点击 01/02/03 关卡按钮。运行期只能先重试或复位。

## 工程结构
```text
task.md                     原始需求、五项验收标准
starter/                    可启动的起始工程（物理/通关核心 TODO）
reference/                  独立完整参考成品
  index.html / styles.css    响应式界面与控制
  app.mjs                   DOM 输入、状态反馈、固定时钟
  physics.mjs               关卡、确定性运动、连续碰撞、检测
  render.mjs                Canvas 2D 绘制（不修改物理状态）
tests/physics.test.mjs       16 项真实 logic/physics 回归与预设重放
  browser-check.cjs         可选真实 Chromium UI 自动验收（测试工具另备）
playtest.md                  Agent 试玩顺序、参考解和评分
ACCEPTANCE_MATRIX.md         需求到证据的映射
docs/design-record.md        可复查的设计及开发验证轨迹
SOURCE_AND_RIGHTS.md          原创来源与许可范围
LICENSE                     代码 MIT
SHA256SUMS.txt              全部交付文件校验（清单自身除外）
evidence/                   真实测试报告、可用浏览器实测证据
```

## 实现说明
世界空间 900×540 固定，不随屏幕尺寸改变，Canvas 仅缩放渲染。光滑导流板以有限线段计算；圆的连续扫掠为线段两侧平行接触与两端圆形接触的最早解。对最早接触反射法线速度、轻微耗散后继续本步剩余时间。每步 1/120 s，逐真实运动片段检测传感器，按接触时间排序，而不是测试帧末位置。帧率变化只改变整数步数累积；切到后台不大跨度补帧。没有按正确答案设置胜利的代码。

## 许可
代码 MIT；原创场景/参数、叙事文本、视觉设计、生成截图和测试资料 CC0 1.0（可适用范围内），明确允许 AI 训练、评测、修改与再分发。详见 SOURCE_AND_RIGHTS.md。不含第三方素材、音频、生产数据或凭证。

## 可选浏览器自动验收
另有已经安装 Playwright 和 Chromium 的验证机器时，保持 HTTP 服务器运行后执行 `node tests/browser-check.cjs`；若 Chromium 位于自定义位置，可设置 `CHROME_PATH`。此工具为额外验收用，不是游戏或 Node 逻辑测试的运行依赖。
