<p align="center">
  <img src="assets/FieldAbout.png" alt="Field-Rydberg Atom Sensor Toolkit" width="128" />
</p>

<h1 align="center">Field-Rydberg Atom Sensor Toolkit</h1>

<p align="center">
  面向里德堡原子电场测量的一体化桌面实验平台：集示波器采集、光谱拟合、Stark 能级计算、噪声谱分析与灵敏度标定于一体。
</p>

<p align="center">
  <strong>Windows（原生 WinUI 3 · 已发布） · macOS（原生 SwiftUI · 已发布）</strong>
</p>

<p align="center">
  <a href="https://nolinreid1999.github.io/Field/">官方网站与全页面交互预览</a>
  &nbsp;·&nbsp;
  <a href="https://apps.microsoft.com/detail/9NGZM0HJF5WX">Microsoft Store</a>
  &nbsp;·&nbsp;
  <a href="https://github.com/NolinReid1999/Field/releases">下载安装包</a>
  &nbsp;·&nbsp;
  <a href="https://nolinreid1999.github.io/Field/privacy.html">隐私政策</a>
</p>

---

## 核心功能

- **采集模式与本地波形工作区**：支持 PicoScope 实时波形采集、滤波/平均/标尺测量与导出；本地模式支持高达 210 万点 CSV 导入、多列 X/Y 轴指定、按分组管理与跨平台 `.field` 工程保存。
- **Stark 标定与能级谱**：内置 **EIT 标定**、**Stark shift 标定**、**AC-Stark** 与 **DC-Stark** 交互式能级扫描、频移反推电场与图上双行标注。
- **低频与微波电场标定**：支持 **Sin 正弦拟合**、**低频线性标定**（工频/外差模式）、**ATS 场强拟合**与**微波线性标定**，支持按文件分组统计平均值及固定截距/斜率约束。
- **噪声谱与灵敏度计算**：基于 Welch 法计算 ASD / PSD 与时域波形，支持自定义多频点实时标注（`Hz / kHz / MHz` 切换），联动 `k₁ / k₂` 校准自动换算电场测量灵敏度（`V/m/√Hz`、`mV/m/√Hz`、`mV/cm/√Hz`、`µV/cm/√Hz`）。
- **ARC Calculator 与实验计算器**：内嵌 ARC 里德堡原子计算（单光子跃迁、双光子激发 / EIT、邻近微波 / RF 跃迁、对态相互作用、寿命/塞曼/波函数/蒸汽池属性）与常用射频/光学/噪声单位换算器。

---

## 平台支持

| 平台 | 界面框架 | 当前状态 | 说明 |
| --- | --- | --- | --- |
| **Windows (x64)** | 原生 **WinUI 3** | 已发布（v2.9.4） | 独立安装包，内置 .NET 与 Python / ARC 计算环境 |
| **macOS** | 原生 **SwiftUI** | 已发布（v2.9.4） | 原生 macOS 体验，与 Windows 端 `.field` 工程文件完全互通 |

---

## 下载与安装

请前往 **[Microsoft Store](https://apps.microsoft.com/detail/9NGZM0HJF5WX)**、本仓库右侧的 **[Releases](../../releases)** 页面或 [夸克网盘](https://pan.quark.cn/s/5d0c1d2fb703) 下载最新版安装程序：

- 最新版本：**v2.9.4**
- Windows 安装文件：`Field-2.9.4-Setup-x64.exe`（64 位 Windows 安装版）
- macOS 安装文件：`Field-2.9.4-Mac.dmg`（Apple Silicon）
- 校验文件：`SHA256SUMS.txt`

### 系统要求

- **操作系统**：Windows 11（64 位 x64）、macOS26及以上
- **运行环境**：安装包已内置 .NET 与 Python / ARC 计算依赖，**无需单独安装运行环境**
- **硬件驱动**（仅实时采集需要）：使用 PicoScope 示波器实时采集前请安装官方 [PicoSDK 驱动](https://www.picotech.com/downloads)

### 安装包 SHA-256 校验（PowerShell）

```powershell
Get-FileHash .\Field-2.9.4-Setup-x64.exe -Algorithm SHA256
```

将输出的哈希值与 Release 中附带的 `SHA256SUMS.txt` 比对一致即可安装。

---

## 更新日志

### v2.9.4

- **双通道自动更新**：Windows 独立 EXE 安装版接入 GitHub Releases 自动更新通道，Microsoft Store MSIX 版维持商店更新通道，均在每天首次启动时自动检查一次并支持 7 天稍后提醒。
- **智能直链解析**：客户端与官网「直接下载」按钮按文件后缀（`.dmg` / `.exe`）自动匹配最新发布包，不受文件名或仅发布单端版本影响。
- **MSIX 图标高清修复**：补齐 72 套高 DPI 与无底板（`unplated`）任务栏/开始菜单图标并合并进 `resources.pri`，彻底消除图标缩放模糊与边缘灰边。

### v2.9.3

- **采集模式全面改版**：底部 6 组设置改为 3 列 × 2 行严格等分卡片，离线波形迁入「设置 → 设备与连接」，新增光标逐位步进、自定义采样率自动适配时基、空态即时标尺与可拖动触发电平指针。
- **外差模式单锚点标定**：低频线性标定外差模式重构为单锚点 `√W` 纵轴重标定（`α = Eₘ / √Pₘ`），保持原始 `(Sin, √W)` 线性形态与 `R²`，未匹配锚点前不提前绘图拟合。
- **微波链路与全局修复**：对齐微波线性拟合与 ATS 记录列表及每条独立功率，修复 EIT 跨采样率平均、重应用防混用、20 MS/s 绘图溢出及跨平台工程还原等 20+ 处问题。

### v2.9.1

- **线性拟合精简与全局算法设置**：移除页面内“最小二乘”选项与字样，在「设置」页新增全局线性拟合方式（最小二乘 / 绝对残差 / 双平方）并联动灵敏度 `k₁ / k₂` 拟合。

完整历史更新请查看 [CHANGELOG.md](CHANGELOG.md)。

---

## 版权与开源声明

本仓库仅用于发布 **Field-Rydberg Atom Sensor Toolkit** 的编译安装包、版本校验信息与使用说明，**不开放源代码**。

- 主开发者：NolinReid
- 协助开发：Codex、Antigravity
- 版权详情请参阅 [LICENSE](LICENSE)
