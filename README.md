# ZWRT ZX279133 固件编译仓库

轻量编译配置仓库；不在仓库内保存 ZWRT 源码。GitHub Actions 每次 clone `fxfall/ZWRT@next` 后编译。

## 机型矩阵

- `star_sg350h`：STAR SG350H，输出 sysupgrade 与 initramfs。
- `zte_f7615mv3`：ZTE F7615MV3，当前 Stage-1 阶段仅输出 initramfs，供 TTL + TFTP 内存引导验证；不生成可直接写闪存的 sysupgrade。

## 内置插件方向

### 代理与网络服务

- **Prism-RS**：不随固件 rootfs 打包；r115 tarball 作为独立 Release 产物保留，全新刷机后手动安装。已安装的配置、规则、资料和核心文件由 sysupgrade keep/升级脚本保护。
- **Nikki Concord（nikkic）**：APK、核心二进制和离线 GeoIP 数据不再打包进固件；APK 后续需要时手动安装。APK 声明的运行依赖保留在机型配置中，避免重装时缺少防火墙、TPROXY、TUN、ucode、证书和命令行工具。
- **Tailscale**：`tailscale` 与 `luci-app-tailscale-community`。
- **Lumen**：`luci-app-lumen`，用于 DDNS、ACME、反向代理和端口中继。
- 防火墙与透明代理运行时：`firewall4`、`nftables-json`、`iputils-arping`、`ucode-mod-fs`、`ucode-mod-ubus`。

### ZMesh

- `zmeshd-ir`、`zmeshd`、`zmesh-ctl`、`luci-app-zmesh`。
- `zmesh-agent`、`zmesh-mod-zte-oem`、`zmesh-mod-tplink-tpds`。

### KSMBD / SMB

- `kmod-fs-ksmbd`、`kmod-fs-netfs`、`kmod-fs-smbfs-common`。
- `ksmbd-server`、`ksmbd-hotplug`、`luci-app-ksmbd`。

### 外设、存储与局域网工具

- VirtualHere：`luci-app-virtualhere`、`luci-i18n-virtualhere-zh-cn`，服务器二进制由 CI 解包。
- QuarkDrive WebDAV：`luci-app-quarkdrive-webdav`、`luci-i18n-quarkdrive-webdav-zh-cn`；后端二进制不随固件打包。
- 隧道与存储 kmod：GRE、IPIP、SIT、VXLAN、NTFS3、exFAT、FUSE、loop、USB UAS。
- Wake-on-LAN：`luci-app-wol`、`etherwake`。
- HomeBox 局域网测速二进制由 CI 解包；`luci-app-homebox` 提供 LuCI 面板。

### TR-069 / CWMP

- `easycwmp`、`libmicroxml`、`luci-app-easycwmp`、`rpcd-mod-file`；本地包源码位于 `packages/`。

## nikkic 保留的运行依赖

来自 `luci-app-nikki-concord` APK 控制信息，并在两个机型配置中保留：

- `rpcd-mod-ucode`、`ucode-mod-uci`
- `ca-bundle`、`curl`、`yq`、`ip-full`、`jsonfilter`
- `kmod-inet-diag`、`kmod-nft-socket`、`kmod-nft-tproxy`、`kmod-tun`、`kmod-dummy`
- `firewall4`、`nftables-json` 同时供 Prism-RS 和防火墙使用
- `kmod-npu-tun` 为后续 NPU TUN 桥接预留

## F7615MV3 临时补丁

CI 在 clone next 后，把 F7615MV3 DTS 中 2.5G PHY 复位脚从 `gpio0.8` 改为真机验证可用的 `gpio1.0`；上游合入后可删除该步骤。

## 缓存

- `zwrt/.ccache`：ccache 编译缓存。
- `zwrt/dl`：源码下载包缓存。
- 首次冷编译需要生成缓存；第二次及以后增量编译依赖缓存命中。

## 重建范围

- 本次重建只包含 ZWRT ZX279133 矩阵：`star_sg350h`、`zte_f7615mv3`。
- AN7581 / PonWrt 仓库不推送、不触发、不清缓存。
- Prism-RS 本体不进入固件；代理运行依赖、sysupgrade keep 规则和独立 rootfs tarball 继续保留。
- 每个 Job 启动时 clone 最新 `fxfall/ZWRT@next`；编译完成后用 Release tag 或 build.log 中的源码 SHA 核对上游修复是否包含在内。
