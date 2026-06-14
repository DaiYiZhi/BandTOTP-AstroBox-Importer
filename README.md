# BandTOTP AstroBox Importer

AstroBox API level 1 desktop plugin for importing `otpauth://totp/...` text exports into BandTOTP on Xiaomi Smart Band 10 series devices.

This repository contains the TypeScript source for the JS AstroBox plugin. The installed plugin name is still `BandTOTP-Importer-JS`, and the AstroBox entry point remains `main.js`.

## English

### Download

Download `BandTOTP-Importer-JS.abp` from the latest GitHub Release:

https://github.com/Dustbin-lst/BandTOTP-AstroBox-Importer/releases

### Use

1. Install the BandTOTP RPK on the band through AstroBox.
2. Install `BandTOTP-Importer-JS.abp` in AstroBox.
3. Connect the Xiaomi Smart Band 10 series device.
4. Open BandTOTP on the band and keep it open.
5. Open this importer plugin, pick a UTF-8 `.txt` file, then import.

### Input Format

Create a UTF-8 `.txt` file with one TOTP URI per line:

```text
otpauth://totp/GitHub:alice@example.com?secret=JBSWY3DPEHPK3PXP&issuer=GitHub
otpauth://totp/my-steam-user?secret=JBSWY3DPEHPK3PXP&name=Steam
```

Blank lines and lines beginning with `#` are ignored.

The importer sends this payload shape to the band app:

```json
{"list":[{"name":"GitHub","usr":"alice@example.com","key":"JBSWY3DPEHPK3PXP","algorithm":"SHA1","digits":6,"period":30}]}
```

### Limits

The current BandTOTP band app calculates SHA1, 6-digit, 30-second TOTP codes. Non-Steam entries using other `algorithm`, `digits`, or `period` values are rejected so invalid codes are not silently imported.

Steam entries are accepted for compatibility and are still sent to the band app using the same BandTOTP payload shape.

### Build From Source

Requirements:

- Node.js 24 or newer
- npm 11 or newer
- Python 3

Install dependencies and run checks:

```powershell
npm ci
npm run typecheck
npm test
```

Build the AstroBox package:

```powershell
npm run package
```

The local output is written to `dist/BandTOTP-Importer-JS.abp`. The `dist/` directory is intentionally ignored by Git; release builds attach the `.abp` file to GitHub Releases.

### FAQ

**Why is the package private?**  
This project is distributed as an AstroBox `.abp` plugin, not as an npm package. `private: true` prevents accidental npm publishing.

**Why is `dist/` ignored?**  
Build output changes often and is better distributed as a Release artifact.

**What if an older test importer is installed?**  
Uninstall the older package first, then install `BandTOTP-Importer-JS`.

## 中文

### 下载

从最新 GitHub Release 下载 `BandTOTP-Importer-JS.abp`：

https://github.com/Dustbin-lst/BandTOTP-AstroBox-Importer/releases

### 使用

1. 先通过 AstroBox 把 BandTOTP RPK 安装到手环。
2. 在 AstroBox 中安装 `BandTOTP-Importer-JS.abp`。
3. 连接小米手环 10 系列设备。
4. 在手环上打开 BandTOTP，并保持前台打开。
5. 打开本导入插件，选择 UTF-8 编码的 `.txt` 文件，然后导入。

### 输入格式

准备一个 UTF-8 `.txt` 文件，每行一个 TOTP URI：

```text
otpauth://totp/GitHub:alice@example.com?secret=JBSWY3DPEHPK3PXP&issuer=GitHub
otpauth://totp/my-steam-user?secret=JBSWY3DPEHPK3PXP&name=Steam
```

空行和以 `#` 开头的行会被忽略。

插件会向手环应用发送如下数据结构：

```json
{"list":[{"name":"GitHub","usr":"alice@example.com","key":"JBSWY3DPEHPK3PXP","algorithm":"SHA1","digits":6,"period":30}]}
```

### 限制

当前 BandTOTP 手环端只计算 SHA1、6 位、30 秒周期的 TOTP。非 Steam 条目如果使用其他 `algorithm`、`digits` 或 `period`，导入器会拒绝该行，避免导入后生成错误验证码。

Steam 条目会为了兼容性被接受，但发送给手环端的数据结构仍保持 BandTOTP 当前格式。

### 从源码构建

环境要求：

- Node.js 24 或更新版本
- npm 11 或更新版本
- Python 3

安装依赖并运行检查：

```powershell
npm ci
npm run typecheck
npm test
```

构建 AstroBox 插件包：

```powershell
npm run package
```

本地产物会生成到 `dist/BandTOTP-Importer-JS.abp`。`dist/` 不提交到 Git；正式发布时通过 GitHub Release 附件分发 `.abp`。

### 常见问题

**为什么 `package.json` 里是 `private: true`？**  
这个项目发布的是 AstroBox `.abp` 插件，不是 npm 包。保留 `private: true` 可以避免误发布到 npm。

**为什么不提交 `dist/`？**  
构建产物变化频繁，更适合作为 Release 附件分发。

**如果以前安装过测试版导入器怎么办？**  
先卸载旧包，再安装 `BandTOTP-Importer-JS`。
