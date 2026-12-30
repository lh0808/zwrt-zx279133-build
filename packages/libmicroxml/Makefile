include $(TOPDIR)/rules.mk

PKG_NAME:=libmicroxml
PKG_VERSION:=1.0
PKG_RELEASE:=1

PKG_SOURCE_PROTO:=git
PKG_SOURCE_URL:=https://github.com/pivasoftware/microxml.git
PKG_SOURCE_VERSION:=80a15162f3a8318c70e8688d8ecbfc38676bd9a2
PKG_MIRROR_HASH:=skip

PKG_LICENSE:=LGPL-2.0-or-later
PKG_MAINTAINER:=zwrt-zx279133-build

include $(INCLUDE_DIR)/package.mk

define Package/libmicroxml
  SECTION:=libs
  CATEGORY:=Libraries
  TITLE:=microxml XML parsing library (easycwmp fork of Mini-XML)
endef

define Package/libmicroxml/description
 microxml is a tiny XML parsing library used by easycwmp (TR-069 client).
endef

define Build/Configure
	sed -e 's@#undef HAVE_LONG_LONG@#define HAVE_LONG_LONG 1@' \
		-e 's@#undef HAVE_SNPRINTF@#define HAVE_SNPRINTF 1@' \
		-e 's@#undef HAVE_VSNPRINTF@#define HAVE_VSNPRINTF 1@' \
		-e 's@#undef HAVE_STRDUP@#define HAVE_STRDUP 1@' \
		-e 's@#undef HAVE_PTHREAD_H@/* #undef HAVE_PTHREAD_H */@' \
		-e 's@#define MXML_VERSION.*@#define MXML_VERSION "microxml 1.0"@' \
		$(PKG_BUILD_DIR)/config.h.in > $(PKG_BUILD_DIR)/config.h
endef

define Build/Compile
	$(TARGET_CC) $(TARGET_CFLAGS) $(TARGET_CPPFLAGS) -fPIC -shared \
		-Wl,-soname,libmicroxml.so.1 \
		-o $(PKG_BUILD_DIR)/libmicroxml.so.1.0 \
		$(PKG_BUILD_DIR)/mxml-*.c
	ln -sf libmicroxml.so.1.0 $(PKG_BUILD_DIR)/libmicroxml.so.1
	ln -sf libmicroxml.so.1 $(PKG_BUILD_DIR)/libmicroxml.so
endef

define Build/InstallDev
	$(INSTALL_DIR) $(1)/usr/include $(1)/usr/lib/pkgconfig
	$(INSTALL_DATA) $(PKG_BUILD_DIR)/microxml.h $(1)/usr/include/
	$(CP) $(PKG_BUILD_DIR)/libmicroxml.so* $(1)/usr/lib/
	printf '%s\n' \
		'prefix=/usr' \
		'includedir=/usr/include' \
		'libdir=/usr/lib' \
		'' \
		'Name: microxml' \
		'Description: microxml XML parsing library' \
		'Version: 1.0' \
		'Libs: -lmicroxml' \
		> $(1)/usr/lib/pkgconfig/microxml.pc
endef

define Package/libmicroxml/install
	$(INSTALL_DIR) $(1)/usr/lib
	$(CP) $(PKG_BUILD_DIR)/libmicroxml.so* $(1)/usr/lib/
endef

$(eval $(call BuildPackage,libmicroxml))
