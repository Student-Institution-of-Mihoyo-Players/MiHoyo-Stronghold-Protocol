# MiHoYo Stronghold Protocol · 卫戍协议：盟约

An unofficial, non-commercial browser game for solo play and 1–4 player co-op. This fork of the upstream fan remake of the Arknights mode *Stronghold Protocol: Alliance* reuses its deterministic combat engine and match backend to add *Honkai: Star Rail* characters, skills, and effects through plugins. The Arknights modes remain playable. [Upstream Stronghold Protocol](https://github.com/sganggs/Stronghold-Protocol)

## Quick Start

Install Node.js 22 or 24, then clone and start the project.

```bash
git clone https://github.com/Student-Institution-of-Mihoyo-Players/Mihoyo-Stronghold-Protocol.git
cd Mihoyo-Stronghold-Protocol
npm ci
npm run setup
npm start
```

Open `http://localhost:3000` to play. For co-op, share the LAN address printed at startup. Check the Releases page for full and lite bundles when published. [Releases](https://github.com/Student-Institution-of-Mihoyo-Players/Mihoyo-Stronghold-Protocol/releases)

- Choose a bundle, run from source, configure ports, or host over the internet. [Deployment Guide](docs/DEPLOY.md), including [optional local client assets](docs/DEPLOY.md#6-local-client-assets-optional)
- Learn the match flow, controls, and language settings. [Playing Guide](docs/PLAYING.md)
- See what changed in each version. [Changelog](CHANGELOG.md)

## Honkai: Star Rail Plugins

The source checkout includes the March 7th test plugin. Ask the project developers for the matching March 7th assets ZIP, then run this from the project directory with the ZIP's actual path.

```bash
npm run setup -- --no-assets --no-local --no-scenes --march7-assets "./hsr-march-test-1.0.0-assets.zip"
```

As room host, open **Vanilla / Plugins**, select **March 7th Test**, and apply it before starting the match. [March 7th plugin guide](plugins/hsr-march-test/README.md)

The design team owns character kits and balance. Use approved specs when implementing plugin content. [Plugin Authoring Guide](docs/PLUGIN-GUIDE.md) · [Plugin Reference](docs/PLUGINS.md)

## Development and Contributions

Issues in English or Chinese are welcome for bug reports, rule discrepancies, and suggestions. External PRs are temporarily by invitation. [Contributor Guide](CONTRIBUTING.md)

- Find the server, client, and shared simulation entry points. [Architecture](docs/ARCHITECTURE.md)
- Check test commands and GitHub workflow coverage. [Contributor Guide](CONTRIBUTING.md#2-running-tests) · [CI](docs/CI.md)

## License and Credits

Project code is licensed under GPL-3.0-or-later. Game content belongs to its respective rights holders. [License](LICENSE) · [Copyright and Usage Notice](NOTICE.md) · [Third-party Notices](THIRD-PARTY-NOTICES.md)

## 中文说明

本项目从《明日方舟》「卫戍协议：盟约」的非官方浏览器复刻项目派生，复用战斗与对局引擎，以插件方式加入《崩坏：星穹铁道》内容。原有玩法支持单人和 1–4 人合作。首次启动可在语言选择器中切换简体中文。[上游项目](https://github.com/sganggs/Stronghold-Protocol)

欢迎提交中文或英文 Issue，外部 PR 暂时仅限受邀贡献者。[部署指南](docs/DEPLOY.md) · [玩法指南](docs/PLAYING.md) · [贡献指南](CONTRIBUTING.md) · [版权声明](NOTICE.md)
