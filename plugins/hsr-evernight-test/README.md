# 长夜月 · 战斗逻辑原型

这是独立角色插件，房间还需启用 `currency-protocol`。仅绑定该插件提供的 **Beast Garden（奇兽花园）** 羁绊；梦境交织和召唤流派羁绊尚未建立。

## 当前玩法

- 1 阶、特种近战位、本体阻挡 1。普通攻击按远程法术弹道结算；`orb` 用作战斗逻辑类型，画面上由插件特效绑定显示伞射小水母。
- 为观察子弹飞行，普通和进阶形态的占位攻击范围在十字形正前方延长至 5 格；两侧格子不变。
- 休整时部署长夜月，水母丛作为**独立的可部署棋子**优先摆在她朝向的正前方；该格不可用时进入手牌。备战期间可单独挪动，开战后按锁定棋盘战斗。占一格、阻挡 2、再部署时间暂定 40 秒。引擎数据仍以 `kind: summon` 标记可部署 token；将来的「召唤」羁绊须把这类可部署召唤物纳入加成对象，部署方式不改变其召唤物身份。
- 自动触发技能「水母庇护（暂定）」只作用于该长夜月自己的水母丛：恢复其最大生命值的 25%，攻击速度 +30，持续 8 秒。初始技力 0、消耗 20；技力满时自动释放，不要求攻击范围内有敌人。若水母丛满血，治疗部分不会产生可见效果，但攻速加成仍会生效。

`[ASSUMED]` 当前生命、攻击、防御、费用、攻击间隔、范围、技能 SP、治疗比例和攻速增益都是测试数值。以“特种”记录本体职业，以召唤物的近战输出表现设计中的“近卫”部分。游戏的角色职业字段只能填一个值。

## Spine 与美术

战斗本体使用三周年 `1413_长夜月` 的坐姿骨架。首发 `Attack` 分段抬手，在 0.32 秒触发 `OnAttack`；连续射击使用带有轻微手臂和身体动作的 `AttackAim`，两发之间回到保留原始头发、飘带和呼吸动作的持伞 `Aim` 姿态。停止攻击后回到坐姿并隐藏雨伞。雨伞绑定右手骨骼，不做枪式后坐力。`Skill` 做短促抬伞动作；原始待机和表情保留。水母丛只是一张完整图和一个根骨，`Attack` 整张图上下弹动，不拆成多张部件；图片尺寸放大至先前的约 3.5 倍，骨架落点抵消原图底部的透明留白，触手接近格子地面。

`local-art/evernight-art/` 只保留最新的雨伞、小水母子弹和水母丛原图。媒体在 Git 忽略的 `assets/spine/evernight/` 和 `fx/` 中。小水母单帧特效宽度约 0.55 格；骨架提供 `evernight-umbrella-tip` 发射点，蓄力 0.2 秒时跟随伞尖移动，再以 4 格/秒从最后的伞尖位置飞向目标。骨架尚未载入时使用角色前方 0.55 格的备用起点。这是画面时序；命中伤害仍由战斗模拟结算。单独的 `.cache/evernight-work/hsr-evernight-test-0.1.0-assets.zip` 包含 `assets/` 和 `fx/` 目录，提取到 `plugins/hsr-evernight-test/` 即可安装；不要将 ZIP 或媒体提交到 Git。源码检出的本地重建命令：

```powershell
node local-art/evernight-spine-3.8/build-media.mjs
node tools/plugin.mjs pack hsr-evernight-test
```

头像、商店头像和详情立绘从 2560 × 1440 原画分别裁切，不重新绘制。`avatar.png` 聚焦面部，`shop-portrait.png` 聚焦头肩和上身，`illustration.png` 保留完整人物且避开原图中的标志与文字。原画保存在 Git 忽略的 `local-art/evernight-art/evernight-illustration-source.png`；重建命令：

```powershell
& ./local-art/evernight-spine-3.8/build-portraits.ps1
node tools/plugin.mjs pack hsr-evernight-test
```

## 验证

从仓库根目录运行：

```powershell
node tools/plugin.mjs check hsr-evernight-test --strict
node --test test/plugins/evernight.test.js
node tools/plugin.mjs pack hsr-evernight-test
```

针对性测试验证休整阶段的前方部署、阻挡 2、战斗中 40 秒再部署、水母丛攻击，以及两名长夜月的技能不会治疗或加速对方的水母丛。
