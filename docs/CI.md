# CI（持续集成）

主 CI 在 PR 更新和推送到 `main` 时触发。开发分支的普通 push 不触发主 CI。

- 自动 CI 的 `pr-tests` 在 Ubuntu / Node 22 上并行运行 16 片，覆盖 `npm test` 中除独立 Golden 作业以外的所有文件，包含原来的两个战斗冒烟文件。
- 自动 CI 的 `pr-golden` 在独立的 Ubuntu / Node 22 作业中，用 4 个 worker 运行 `test/golden.test.js` 的全部场景，包含测试文件的结构和错误检查。
- 自动 CI 的 `node24` 在 Ubuntu / Node 24 上跑 `npm run test:guards`，覆盖分片、工作流和测试运行器。维护者 #833 确定了这个范围。
- 自动 CI 的 `tooling` 在 Ubuntu / Node 22 上跑 lint、导入边界、类型检查、setup 检查和服务器冒烟测试。lint 警告允许通过。
- 手动 Full CI 的 `test` 在 Ubuntu 和 Windows 上各用 Node 22 跑四片，覆盖完整的 `npm test`、setup 和服务器冒烟。Windows 旧矩阵最慢的已完成作业用时 29 分 36 秒（run 45998283062），作业上限为 35 分钟。
- 手动 Full CI 的 `golden` 在独立的 Ubuntu / Node 22 作业中比较全量 Golden，有差异则失败并报告场景和字段。

自动 CI 共 19 个并行作业，每个的超时上限为 5 分钟。验证整体目标时，从 workflow 创建到最后一个作业结束计算耗时，并同时记录最慢作业与测试步骤的耗时。GitHub 分配 runner 的排队时间在作业超时之外。需 Chrome、本地素材或本地数据的用例保留原有启用条件。自动 CI 的各作业可用作分支保护所需检查。

发布前可在 Actions → Full CI → Run workflow 选择待发布分支，运行 Ubuntu/Windows 全量、服务器冒烟和 Golden。
新建工作流进入默认分支后，GitHub 才会提供手动入口。Full CI 有独立并发组，自动检查不会取消它。用手动结果验收前应核对运行的提交 SHA。
Python 3.8 语法检查在解包工具、`tools/setup.mjs`、对应测试或工作流变更时运行，也能单独手动触发。
Node 24 守卫每次都会核对 Python 最低版本与工作流配置是否一致。

本机 `npm run ci`（`node tools/ci.mjs`）依次复跑 setup、全量测试、冒烟、CI 守卫、lint、导入边界和类型检查。
`--only`、`--keep-going`、`--list` 见 [CONTRIBUTING.md](../CONTRIBUTING.md)。本地测试步骤清除继承的分片与报告变量；全量 Golden 另跑 `npm run golden`。

## 分片契约

`ci-shards.json` 保存逐文件计权输入。`tools/ci-shards.mjs` 读取与 `tools/ci.mjs` 相同的 `TEST_FILES`，按权重降序依次放入最轻的一片，同权重按文件名、同负载按片号裁决。

1. 每个测试文件在 Full CI 的每个系统上恰好出现一次。自动 CI 的 16 片加上 Golden 作业也让每个文件恰好出现一次。新增文件默认进入两套 CI，按 `defaultMs` 计权。
2. 两个矩阵的最大与最小估计负载之比均不超过 `MAX_IMBALANCE = 1.3`。
3. 分配不依赖时钟、网络或随机数。
4. 每个 workflow 必须列齐对应矩阵的片号。漏片、重复片或改变系统和 Node 组合会让 `test/ci.test.js` 失败。

`test/ci-shards.test.js` 检查文件覆盖、陈旧键、未测量占比和负载；`test/test-run.test.js` 检查环境到执行文件的映射。

```bash
npm run shards -- --check
node tools/ci-shards.mjs --print 0
node tools/ci-shards.mjs --run 0
SHARD=2 npm test
PR_SHARD=2 npm test
PR_SHARD=2 node tools/test-run.mjs --list
```

`npm test` 在两个分片变量都未设置时跑全量，两者同时设置会报错。`JUNIT=report.xml npm test` 可额外输出 JUnit，reporter 参数必须位于测试文件之前。CI 用 `TEST_TIMINGS` 记录 Node 22 每个文件的测试耗时。自动 CI 的 artifact 名为 `pr-test-timings-shard-<n>-attempt-<attempt>`，保留 3 天。Full CI 的 artifact 名为 `test-timings-<os>-shard-<n>-attempt-<attempt>`。文件耗时不含安装、setup 和冒烟检查。

本地默认的 `npm test` 在并行测试结束后单独运行双人首领战性能基准，避免同次运行的测试争用 CPU。任一阶段失败都会让命令失败。CI、指定分片和显式输出报告的运行使用一次测试进程。

## 权重来源与更新

当前权重来自 fork 的 [CI run 45998278378](https://github.com/Student-Institution-of-Mihoyo-Players/Mihoyo-Stronghold-Protocol/actions/runs/45998278378) 四份完整的 Windows / Node 22 逐文件报告，覆盖全部 1149 个测试文件。按该次运行的计时，最轻和最重分片的估计工作量之比从约 1.43 降到 1.00。用独立的 PR run 45998283062 的 Windows 计时回算，同一比值从约 2.85 降到 1.18。此前 #836 的权重来自 run 39617468541。文件耗时相加是估计工作量，因文件并行而不等于任务墙钟；不要拿本机耗时替换 CI 权重。

在 run 45998278378 中，旧版 Ubuntu 四片的测试步骤分别约 12、16、18 和 22 分钟，全量 Golden 用 1 个 worker 跑了约 8 分钟。原本串行的三个联机配置拆到各自的文件，单人种子测试也从其他长对局测试中拆出；新增文件按该次 Ubuntu 的逐用例时长计权，每个配置仍默认跑 20 个种子。公开仓库的标准 Ubuntu runner 有 4 个 vCPU，自动 CI 用 16 片运行测试并给全量 Golden 独立的作业。组织的并发额度由 GitHub 计划决定。[GitHub runner 规格](https://docs.github.com/en/actions/reference/runners/github-hosted-runners) · [Actions 并发限制](https://docs.github.com/en/actions/reference/limits)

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
