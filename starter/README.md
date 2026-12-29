# 起始工程（不是参考成品）

启动整个交付目录的服务器后访问 `/starter/index.html`。已有：

- 响应式 HTML/CSS 仪表台，Canvas 绘制、导流板选择、档位、闸门、状态 UI。
- 3 个原创关卡的精确几何数据（`LEVELS`），世界坐标单位 px；球半径 10，重力 800 px/s²。
- 基础数据结构、控制入口及空方法，明确留下待实现接口。

完成 `physics.mjs` 的 TODO：连续移动圆与有限线段/端点碰撞；剩余时间推进；运行锁定和单球释放；扫掠检测传感器按真实接触先后；开放出口及成功/失败判定；固定步长时钟。可以按题目改 UI，但不可删去验收规则。

自测（Mac/Linux/Bash）：

```sh
GRAVITY_TARGET=starter node --test tests/*.test.mjs
```

PowerShell：

```powershell
$env:GRAVITY_TARGET="starter"; node --test tests/*.test.mjs; Remove-Item Env:GRAVITY_TARGET
```

初始状态刻意不通过物理与通关相关测试。这是题目的起点，不是缺失依赖。实现完成后上述测试应全部通过。教学参考答案位于独立 `reference/`，可在自主完成后对照。
