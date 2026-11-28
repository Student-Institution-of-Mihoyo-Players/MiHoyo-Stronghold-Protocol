# CI（持续集成）

分片只分配测试文件，不减少全量测试集合。主 CI 在 PR 更新和推送到 `main` 时触发。开发分支的普通 push 不触发主 CI。

- `test (os, node, shard)`：仅手动运行，Ubuntu / Windows × Node 22 × 片 0–3，共 8 个任务。每个任务做 setup 检查、自己一片的测试和服务器冒烟测试。main 和 PR #1 的 Windows 片 1–3 均触发原有的 20 分钟上限，重新计权前最慢的已完成 Windows 作业用时 29 分 36 秒（run 45998283062），因此作业上限为 35 分钟，留出 runner 负载余量。
- `node24`：Ubuntu / Node 24，只跑 `npm run test:guards`（分片、工作流接线、测试运行器），超时 15 分钟。维护者 #833 接受此范围，不代表 Node 24 全量套件已验证。
- `tooling`：Ubuntu / Node 22 跑 lint、导入边界、类型检查及少量战斗冒烟测试；lint 警告不失败。
- `golden`：仅手动运行，独立 Ubuntu / Node 22，全量 `npm run golden`，有差异则失败，绝不更新期望。

PR 和 `main` push 的主 CI 只运行 `node24` 和 `tooling`。评审时在 PR 中记录最终提交 SHA 对应的本地
`npm run ci -- --keep-going` 与 `npm run golden` 结果。启用分支保护时，只将每个 PR 都会报告的
`node 24 (CI guards)` 和 `tooling (lint, imports, typecheck)` 设为必需检查。

发布前可在 Actions → Full CI → Run workflow 选择待发布分支，运行 Ubuntu/Windows 全量、服务器冒烟和 Golden。
新建工作流进入默认分支后，GitHub 才会提供手动入口。Full CI 有独立并发组，自动检查不会取消它。用手动结果验收前应核对运行的提交 SHA。
Python 3.8 语法检查在解包工具、`tools/setup.mjs`、对应测试或工作流变更时运行，也能单独手动触发。
Node 24 守卫每次都会核对 Python 最低版本与工作流配置是否一致。

本机 `npm run ci`（`node tools/ci.mjs`）依次复跑 setup、全量测试、冒烟、CI 守卫、lint、导入边界和类型检查。
`--only`、`--keep-going`、`--list` 见 [CONTRIBUTING.md](../CONTRIBUTING.md)。本地测试步骤清除继承的 `SHARD` 和 `JUNIT`，保证全量且不意外写报告；全量黄金另跑 `npm run golden`。本地不复制 CI 的系统或 Node 版本矩阵。

## 分片契约

`ci-shards.json` 保存四片的计权输入；`tools/ci-shards.mjs` 读取与 `tools/ci.mjs` 相同的 `TEST_FILES`，按权重降序依次放入最轻的一片，同权重按文件名、同负载按片号裁决。

1. 每个测试文件恰好出现一次，新增文件按 `defaultMs` 计权。
2. 最大与最小估计负载之比不超过 `MAX_IMBALANCE = 1.3`。
3. 分配不依赖时钟、网络或随机数。
4. workflow 必须列齐 `0..SHARD_COUNT-1`，每个片号一次；漏片、重复片或改变系统/Node 组合会让 `test/ci.test.js` 失败。

`test/ci-shards.test.js` 检查文件覆盖、陈旧键、未测量占比和负载；`test/test-run.test.js` 检查环境到执行文件的映射。

```bash
npm run shards -- --check
node tools/ci-shards.mjs --print 0
node tools/ci-shards.mjs --run 0
SHARD=2 npm test
```

`npm test` 未设 `SHARD` 时仍跑全量；手动设置才跑指定片。`JUNIT=report.xml npm test` 可额外输出 JUnit，reporter 参数必须位于测试文件之前。CI 用 `TEST_TIMINGS` 记录 Node 22 每个文件的测试耗时，通过 `test-timings-<os>-shard-<n>-attempt-<attempt>` artifact 下载。文件耗时不含安装、setup 和冒烟检查。

## 权重来源与更新

当前权重来自 fork 的 [CI run 45998278378](https://github.com/Student-Institution-of-Mihoyo-Players/Mihoyo-Stronghold-Protocol/actions/runs/45998278378) 四份完整的 Windows / Node 22 逐文件报告，覆盖全部 1149 个测试文件。按该次运行的计时，最轻和最重分片的估计工作量之比从约 1.43 降到 1.00。用独立的 PR run 45998283062 的 Windows 计时回算，同一比值从约 2.85 降到 1.18。此前 #836 的权重来自 run 39617468541。文件耗时相加是估计工作量，因文件并行而不等于任务墙钟；不要拿本机耗时替换 CI 权重。

新增文件通常无需重新计权；某文件明显变慢后，从可归属到文件的 CI 报告更新：

```bash
node tools/test-timings.mjs report.xml
node tools/ci-shards.mjs --write --timings report.xml
```

解析器只接受 `<testcase file="…" time="…">`，没有 `file` 的报告拒绝计权，不从用例名猜路径。CI 的逐文件报告可以直接用于计权。多个报告取每个文件的下中位数；未出现的文件保留原权重。用超时平台的完整报告更新权重，重新检查两平台最慢任务的墙钟，再决定正式上限并保留 runner 负载余量。

## 改工作流

`test/version-assets.test.js` 的 add-only FX 用例只测试元数据合并，使用 PNG 参数且禁止导入 Pillow，
保证未安装图像编码器的 CI 也执行该项。真实 WebP 编码检查由带 Pillow 守卫的纹理测试覆盖（#881）。

先核对目标仓库的分支与工作流，不把 fork 的分支假设写进上游。分片数、矩阵和守卫需同时更新；保留 Full CI 中独立的手动 Golden 与按路径自动触发的 Python 3.8 语法检查。后者固定在 `ubuntu-24.04`：`ubuntu-latest` 自 2026-11-02 起换成 Ubuntu 26.04，`actions/setup-python` 没有它的 Python 3.8 构建（history §37.96），换机型前先查 actions/python-versions 的清单。与改动无关的失败应在报告中说明来源，不能通过缩小测试集合隐藏。素材测试检查本地非音频文件；音频行为测试通过夹具验证，素材安装工具仍报告缺失文件。
