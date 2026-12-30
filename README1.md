# ZWRT ZX279133 固件编译仓库

轻量编译配置仓库；不在仓库内保存 ZWRT 源码。GitHub Actions 每次 clone `fxfall/ZWRT@next` 后编译。

## 机型矩阵

| profile | 机型 | 引导 / 分区 | 产物 |
| :--- | :--- | :--- | :--- |
| `star_sg350h` | 星网锐捷 STAR SG350H | `zxboot-ubi`，免改 U-Boot 变量（32M + 211M UBI） | `initramfs.itb` + `squashfs-sysupgrade.bin` |
| `zte_f7615mv3` | 中兴 ZXHN F7615MV3（移动 `vid=29`，Wi-Fi 6 `MT7916`） | `nand-ubi`，需改 `mtdparts`/`bootcmd`（16M @0x1700000 + 216M UBI） | `initramfs.itb` + `squashfs-sysupgrade.bin` |
| `zte_f7615tv3` | 中兴 ZXHN F7615TV3（电信 `vid=142`，Wi-Fi 6 `MT7916`，2.5G 口实测为 `ZX279051` 类 C45 PHY） | `nand-ubi`，需改 `mtdparts`/`bootcmd`（16M @0x1700000 + 216M UBI） | `initramfs.itb` + `squashfs-sysupgrade.bin` |
| `zte_f7005mv3` | 中兴 ZXHN F7005MV3（移动 `vid=5`，纯有线，无 Wi-Fi） | `nand-ubi` 249 MiB 大分区，需改 `mtdparts`/`bootcmd`（16M @0x700000 + 233M UBI） | `initramfs.itb` + `squashfs-sysupgrade.bin` |

> 三款 `nand-ubi` 机型首次刷机都必须 **TTL + TFTP 内存版起步 → `ubiformat /dev/mtd4` → `sysupgrade -n` → 重启抢进 U-Boot 写入 `mtdparts`/`bootcmd` 并 `saveenv`**，且严禁擦写 `u-boot` / `others` / `parameter tags`（含 MAC/SN/LOID 与光模块校准）。分机型步骤见上游 `docs/flashing/ttl-flash-<model>.md`。

## 内置插件方向

- Nikki Concord `0.1.0-r52`：APK 在 CI 中解包进 rootfs。
- FlowProxy（分流 + 去广告）与 Nikki Concord（代理核心）；Prism、AdGuardHome 已移除；Tailscale 及其 LuCI 界面保留。
- KSMBD / SMB：`kmod-fs-ksmbd`、`kmod-fs-netfs`、`kmod-fs-smbfs-common`、`ksmbd-server`、`ksmbd-hotplug`、`luci-app-ksmbd`。
- 隧道与存储 kmod：GRE、IPIP、SIT、VXLAN、NTFS3、exFAT、FUSE、loop、USB UAS。
-  Wake-on-LAN：`luci-app-wol`、`etherwake`。
- zmesh：`zmeshd`、`zmeshd-ir`、`zmesh-ctl`、`luci-app-zmesh`、`zmesh-agent`、`zmesh-mod-zte-oem`、`zmesh-mod-tplink-tpds`；板级配置自动带入 `prplmesh`、`prplmesh-helper`。

## F7615MV3 2.5G PHY 复位脚补丁

CI 在 clone `next` 后会检查 F7615MV3 DTS：若仍是 `reset-gpios = <&gpio0 8 GPIO_ACTIVE_LOW>` 就替换为真机验证可用的 `gpio1.0`，已经是 `gpio1.0` 时直接跳过（幂等，不会因为上游合入而误改）。

- 当前 `fxfall/ZWRT@next` 的 `zx279133-zte-f7615mv3.dts` 已写成 `gpio1.0`，该步骤实际是 no-op，等上游稳定后可删除。
- `zte_f7615tv3` 的 DTS 出厂即为 `gpio1.0`，不需要补丁。
- `zte_f7005mv3` 走 2.5G `RTL8221B`，复位脚为 `gpio0.4` 一路，与该补丁无关，不加。

## 缓存

- `zwrt/.ccache`：ccache 编译缓存。
- `zwrt/dl`：源码下载包缓存。
- 首次冷编译需要生成缓存；第二次及以后增量编译依赖缓存命中。

## 重建范围

- 本次重建包含 ZWRT ZX279133 矩阵：`star_sg350h`、`zte_f7615mv3`、`zte_f7615tv3`、`zte_f7005mv3`。
- AN7581 / PonWrt 仓库不推送、不触发、不清缓存。
- 每个 Job 启动时 clone 最新 `fxfall/ZWRT@next`；编译完成后用 Release tag 或 build.log 中的源码 SHA 核对 zmesh 安全/授权修复、漫游改动、MV3 LED 与 SQM-NPU v6.1 是否包含在内。
- 新增机型只需在 `configs/<profile>.config` 放一份 `.config`、在矩阵里加一行；工作流开跑前会用 `grep "define Device/<profile>"` 校验上游确有该 profile，缺失即 fail-fast。
