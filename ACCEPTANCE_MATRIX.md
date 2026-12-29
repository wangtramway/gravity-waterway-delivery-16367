# 需求—验收矩阵

| 原始编号 | 实现关键点 | 执行证据 | Agent 试玩 | 达标条件 |
|---|---|---|---|---|
| 01 | physics.mjs：sweepCircle、Game.step、SimulationClock；1/120s | physics.test.mjs 中 4 个 01 测试 | P01–P05 可观察惯性/接触 | 双侧线段、端点、高速 16000px/s 不穿透；帧率一致 |
| 02 | Game.setBoard / setSwitch / release / reset；app.mjs 控件状态 | 2 个 02 测试 | P01、P07 | 白名单档位、运行锁定、单球、复位 |
| 03 | swept sensorTime 排序，出口平面与开放区域校验 | 3 个 03 预设路径重放 | P02、P04、P05 | 每关依序满足全部检测器后才通关，均低于时限 |
| 04 | observe/step 的乱序、缺失、关闭闸、边界、时间，reset | 4 个 04 测试 | P01、P03、P06 | 明确失败，重试/复位确定 |
| 05 | level 数据、响应式 CSS、DOM 控件、Canvas 自适应绘制 | 3 个 05 穷举测试（唯一解、75 组合）；真实 Chromium 规定尺寸连续完成三关；见 05-desktop、05-mobile 截图 | P07、全部关卡 | 390×844、1280×720 连续操作；运行/目标/状态/控制显示 |

版权、运行环境及交付齐全性通过 README、starter/README、SOURCE_AND_RIGHTS、LICENSE、SHA256SUMS 逐一核对。自动测试按 `node --test tests/*.test.mjs` 运行。浏览器实测状态以 `evidence/BROWSER_VALIDATION.md` 为准，不据 CSS 源码宣称实测。
