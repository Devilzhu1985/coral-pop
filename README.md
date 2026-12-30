# 珊瑚弹珠 · Coral Pop

从珊瑚浅湾出发，穿过 8 片海域。96 个关卡共用 12 种手绘路线，每片海域会改变路线形状和方向。后期加入多波珠链、变速洋流和六色挑战，海域地图还可以直接开启无尽模式。

| [安卓安装包](https://github.com/Devilzhu1985/coral-pop/releases/latest/download/Coral-Pop.apk) | [浏览器直接玩](https://devilzhu1985.github.io/coral-pop/) |
|:---:|:---:|
| <img src="docs/android.png" width="190" alt="扫码下载最新版 APK"> | <img src="docs/play.png" width="190" alt="扫码打开游戏"> |

## 怎么玩

- 按住并拖动瞄准，松开发射，也可以直接点目标。点头像换珠，金圈表示当前弹珠。
- 同色相连 3 颗即可消除。缺口两端同色会回吸，4 秒内连续消除可叠加分数和回推效果。在珠链进入漩涡前清空每一波。
- 橙色虚线会预告空射代价。普通珠打空会回到备用位，空射还会中断连击。连续空射让珠链依次多走 1、2、3 格，每发最多 3 格，命中或换波后重置。道具弹打空照常消耗，冰封不能抵消空射代价。
- 清空最后一波后结算星星与最佳分数。整关没有空射，额外获得 10% 分数，计入星级与纪录。无尽模式按轮结算。
- 爆破弹炸开一片，冰封停止自然推进 6 秒，彩虹弹清除已出现在轨道上的指定颜色。每关有初始道具，消除积累能量可补充道具。
- 右上角打开海域地图，左上角暂停并调整音乐、音效、动效和设备支持的震动。键盘支持空格换珠、Esc 暂停、1 到 3 选道具。

## 安装与更新

Android 8.0 及以上，建议使用新版 Android System WebView。下载 APK 后打开并确认安装。游戏资源内置，初次启动也可以离线玩。联网时在暂停菜单选择「检查更新」，确认新版本后打开下载的 APK 并选择更新。请勿卸载旧版或清除应用数据。

网页版在线打开并完成缓存后可以离线玩。在 Android 浏览器安装应用，或在 iPhone 的 Safari 分享菜单中选择「添加到主屏幕」。进度、星星和最佳分数保存在本机。网页版与 APK 分开存档，未完成的关卡会从头开始。

## 开发

在仓库根目录运行 `python -m http.server 8000`，打开 `http://localhost:8000`。网页没有运行时框架或在线资源依赖。执行 `node test.cjs` 检查碰撞、消除、道具、轨道间距和全部 96 关的自动试玩。

用 GitHub Actions 的 Android 工作流构建未签名 APK，也可以在 JDK 17、Gradle 8.11.1 和 Android SDK 35 环境运行 `gradle -p android assembleRelease`。用 Android Build Tools 的 apksigner 在本地签名并验证。

发布新版时更新 `android/app/build.gradle` 的 versionName 和 versionCode，版本号格式为 X.Y.Z，versionCode 为 X × 10000 + Y × 100 + Z。同时更新 `app.js` 的 gameVersion 和 `sw.js` 的缓存名。安卓通过 versionCode 区分各版本资源路径，保留原存档域名。沿用应用 ID 和原签名密钥，创建标签为 vX.Y.Z 的正式 Release，上传签名后的 `Coral-Pop.apk` 并设为 Latest。另附同一文件的带版本号副本，如 `Coral-Pop-1.0.2.apk`。原二维码兼容旧版，1.0.2 起应用优先下载版本号对应的文件。
