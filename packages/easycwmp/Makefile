include $(TOPDIR)/rules.mk

PKG_NAME:=easycwmp
PKG_VERSION:=1.8.6
PKG_RELEASE:=1

PKG_SOURCE_PROTO:=git
PKG_SOURCE_URL:=https://github.com/pivasoftware/easycwmp.git
PKG_SOURCE_VERSION:=EasyCwmp-1.8.6
PKG_MIRROR_HASH:=skip

PKG_LICENSE:=GPL-2.0-only
PKG_MAINTAINER:=zwrt-zx279133-build

include $(INCLUDE_DIR)/package.mk

define Package/easycwmp
  SECTION:=utils
  CATEGORY:=Utilities
  TITLE:=EasyCwmp TR-069 (CWMP) client
  DEPENDS:=+libmicroxml +libubus +libuci +libubox +libjson-c +libcurl +curl
endef

define Package/easycwmp/description
 EasyCwmp is an open source implementation of the client CWMP (TR-069) protocol.
endef

# -fcommon: upstream cwmp.h defines event_code_array in a header (old GCC behaviour)
TARGET_CFLAGS += -D_GNU_SOURCE -fcommon

define Build/Configure
	grep -vx 'AM_INIT_AUTOMAKE' $(PKG_BUILD_DIR)/configure.ac > $(PKG_BUILD_DIR)/configure.ac.tmp
	mv $(PKG_BUILD_DIR)/configure.ac.tmp $(PKG_BUILD_DIR)/configure.ac
	(cd $(PKG_BUILD_DIR) && autoreconf -fi)
	$(call Build/Configure/Default)
endef

CONFIGURE_ARGS += \
	--enable-jsonc=1 \
	--with-uci-include-path=$(STAGING_DIR)/usr/include \
	--with-libubox-include-path=$(STAGING_DIR)/usr/include \
	--with-libubus-include-path=$(STAGING_DIR)/usr/include \
	--with-uci-lib-path=$(STAGING_DIR)/usr/lib \
	--with-libubox-lib-path=$(STAGING_DIR)/usr/lib \
	--with-libubus-lib-path=$(STAGING_DIR)/usr/lib

define Package/easycwmp/conffiles
/etc/config/easycwmp
/usr/share/easycwmp/defaults
endef

define Package/easycwmp/install
	$(INSTALL_DIR) $(1)/usr/sbin
	$(INSTALL_BIN) $(PKG_BUILD_DIR)/bin/easycwmpd $(1)/usr/sbin/
	$(INSTALL_DIR) $(1)/etc/config
	$(INSTALL_CONF) $(PKG_BUILD_DIR)/ext/openwrt/config/easycwmp $(1)/etc/config/
	sed -i "s/option enable '1'/option enable '0'/" $(1)/etc/config/easycwmp
	$(INSTALL_DIR) $(1)/etc/init.d
	$(INSTALL_BIN) $(PKG_BUILD_DIR)/ext/openwrt/init.d/easycwmpd $(1)/etc/init.d/
	$(INSTALL_DIR) $(1)/usr/share/easycwmp/functions
	$(INSTALL_BIN) $(PKG_BUILD_DIR)/ext/openwrt/scripts/defaults $(1)/usr/share/easycwmp/
	$(INSTALL_BIN) $(PKG_BUILD_DIR)/ext/openwrt/scripts/easycwmp.sh $(1)/usr/sbin/easycwmp
	$(CP) $(PKG_BUILD_DIR)/ext/openwrt/scripts/functions/common/* $(1)/usr/share/easycwmp/functions/
	$(CP) $(PKG_BUILD_DIR)/ext/openwrt/scripts/functions/tr098/* $(1)/usr/share/easycwmp/functions/
	chmod 0755 $(1)/usr/share/easycwmp/functions/*
endef

$(eval $(call BuildPackage,easycwmp))
