# ZWRT ZX279133 固件编译仓库

轻量编译配置仓库；不在仓库内保存 ZWRT 源码。GitHub Actions 每次 clone `fxfall/ZWRT@next` 后编译。

## 机型矩阵

- `star_sg350h`：STAR SG350H，输出 sysupgrade 与 initramfs。
- `zte_f7615mv3`：ZTE F7615MV3，当前 Stage-1 阶段仅输出 initramfs，供 TTL + TFTP 内存引导验证；不生成可直接写闪存的 sysupgrade。

## 内置插件方向

- Nikki Concord `0.1.0-r52`：APK 在 CI 中解包进 rootfs。
- FlowProxy（分流 + 去广告）与 Nikki Concord（代理核心）；Prism、AdGuardHome 已移除；Tailscale 及其 LuCI 界面保留。
- KSMBD / SMB：`kmod-fs-ksmbd`、`kmod-fs-netfs`、`kmod-fs-smbfs-common`、`ksmbd-server`、`ksmbd-hotplug`、`luci-app-ksmbd`。
- 隧道与存储 kmod：GRE、IPIP、SIT、VXLAN、NTFS3、exFAT、FUSE、loop、USB UAS。
-  Wake-on-LAN：`luci-app-wol`、`etherwake`。
- zmesh：`zmeshd`、`zmeshd-ir`、`zmesh-ctl`、`luci-app-zmesh`、`zmesh-agent`、`zmesh-mod-zte-oem`、`zmesh-mod-tplink-tpds`；板级配置自动带入 `prplmesh`、`prplmesh-helper`。

## F7615MV3 临时补丁

CI 在 clone next 后，把 F7615MV3 DTS 中 2.5G PHY 复位脚从 `gpio0.8` 改为真机验证可用的 `gpio1.0`；上游合入后可删除该步骤。

## 缓存

- `zwrt/.ccache`：ccache 编译缓存。
- `zwrt/dl`：源码下载包缓存。
- 首次冷编译需要生成缓存；第二次及以后增量编译依赖缓存命中。

## 重建范围

- 本次重建只包含 ZWRT ZX279133 矩阵：`star_sg350h`、`zte_f7615mv3`。
- AN7581 / PonWrt 仓库不推送、不触发、不清缓存。
- 每个 Job 启动时 clone 最新 `fxfall/ZWRT@next`；编译完成后用 Release tag 或 build.log 中的源码 SHA 核对 zmesh 安全/授权修复、漫游改动、MV3 LED 与 SQM-NPU v6.1 是否包含在内。
