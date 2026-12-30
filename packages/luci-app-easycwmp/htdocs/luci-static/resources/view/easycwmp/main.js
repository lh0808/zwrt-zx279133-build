'use strict';
'require view';
'require form';
'require fs';
'require poll';

var HELPER = '/usr/libexec/easycwmp-panel';

function helper(cmd) {
	return L.resolveDefault(fs.exec(HELPER, [ cmd ]), { code: -1, stdout: '', stderr: '' });
}

function parseStatus(out) {
	var st = { running: false, enabled: false, pid: '-', version: '-' };

	(out || '').split(/\n/).forEach(function(line) {
		var m = line.match(/^([a-z_]+)=(.*)$/);
		if (!m)
			return;
		if (m[1] == 'running')
			st.running = (m[2] == '1');
		else if (m[1] == 'enabled')
			st.enabled = (m[2] == '1');
		else if (m[1] == 'pid')
			st.pid = m[2] || '-';
		else if (m[1] == 'version')
			st.version = m[2] || '-';
	});

	return st;
}

return view.extend({
	load: function() {
		return helper('status').then(function(res) {
			return parseStatus(res.stdout);
		});
	},

	setMessage: function(text) {
		if (this.msgEl)
			this.msgEl.textContent = text || '';
	},

	makeButton: function(label, style, handler) {
		var btn = E('button', {
			'type': 'button',
			'class': 'btn cbi-button ' + style,
			'style': 'margin:0 8px 8px 0',
			'click': function(ev) {
				ev.preventDefault();
				handler();
			}
		}, label);

		return btn;
	},

	refreshStatus: function() {
		var self = this;

		return helper('status').then(function(res) {
			self.status = parseStatus(res.stdout);
			self.updateStatus();
		});
	},

	updateStatus: function() {
		var st = this.status || { running: false, enabled: false, pid: '-', version: '-' };

		if (this.badgeEl) {
			this.badgeEl.textContent = st.running ? '运行中' : '已停止';
			this.badgeEl.style.color = st.running ? '#2e7d32' : '#c62828';
			this.badgeEl.style.fontWeight = 'bold';
		}
		if (this.pidEl)
			this.pidEl.textContent = st.running ? st.pid : '-';
		if (this.enabledEl)
			this.enabledEl.textContent = st.enabled ? '已开启' : '未开启';
		if (this.verEl)
			this.verEl.textContent = st.version;

		if (this.startBtn)
			this.startBtn.disabled = !!st.running;
		if (this.stopBtn)
			this.stopBtn.disabled = !st.running;
		if (this.toggleBtn)
			this.toggleBtn.textContent = st.enabled ? '取消开机自启' : '设为开机自启';
	},

	runAction: function(action, okText) {
		var self = this;

		if (this.busy)
			return Promise.resolve();

		this.busy = true;
		this.setMessage('正在执行：' + okText + ' …');

		return helper(action).then(function(res) {
			self.busy = false;

			if (res.code && res.code != 0) {
				var detail = ((res.stdout || '') + '\n' + (res.stderr || '')).trim();
				self.setMessage(okText + ' 失败' + (detail ? '：' + detail : '（返回码 ' + res.code + '）'));
			}
			else {
				var out = (res.stdout || '').trim();
				self.setMessage(okText + ' 完成' + (action == 'inform' && out ? '：' + out : ''));
			}

			return self.refreshStatus();
		});
	},

	refreshLogs: function() {
		var self = this;

		if (this.logLoading)
			return Promise.resolve();

		this.logLoading = true;
		if (this.logBtn)
			this.logBtn.disabled = true;

		return helper('logs').then(function(res) {
			self.logLoading = false;
			if (self.logBtn)
				self.logBtn.disabled = false;

			var text = (res.stdout || '').trim();
			self.logEl.textContent = text || '（暂无 easycwmp 日志：服务未运行，或日志已被系统日志缓冲区滚动覆盖）';
			self.logEl.scrollTop = self.logEl.scrollHeight;
		});
	},

	renderStatusPanel: function() {
		var self = this;

		this.badgeEl = E('span', {}, '检测中…');
		this.pidEl = E('span', {}, '-');
		this.enabledEl = E('span', {}, '-');
		this.verEl = E('span', {}, '-');
		this.startBtn = this.makeButton('启动服务', 'cbi-button-apply', function() { self.runAction('start', '启动服务'); });
		this.stopBtn = this.makeButton('停止服务', 'cbi-button-reset', function() { self.runAction('stop', '停止服务'); });
		this.restartBtn = this.makeButton('重启服务', 'cbi-button-action', function() { self.runAction('restart', '重启服务'); });
		this.toggleBtn = this.makeButton('设为开机自启', 'cbi-button-neutral', function() {
			var enabled = !!(self.status && self.status.enabled);
			self.runAction(enabled ? 'disable' : 'enable', enabled ? '取消开机自启' : '设置开机自启');
		});
		this.informBtn = this.makeButton('立即上报（Inform）', 'cbi-button-action', function() {
			self.runAction('inform', '触发连接请求');
		});

		this.msgEl = E('div', { 'style': 'margin:6px 0 10px 0;color:#555' }, '');

		var row = function(label, valueNode) {
			return E('tr', { 'class': 'tr' }, [
				E('td', { 'class': 'td left', 'width': '25%' }, label),
				E('td', { 'class': 'td left' }, valueNode)
			]);
		};

		return E('div', { 'class': 'cbi-section' }, [
			E('h3', {}, '运行状态'),
			E('table', { 'class': 'table' }, [
				row('服务状态', this.badgeEl),
				row('进程 PID', this.pidEl),
				row('开机自启', this.enabledEl),
				row('软件包版本', this.verEl)
			]),
			E('div', { 'style': 'margin-top:10px' }, [
				this.startBtn, this.stopBtn, this.restartBtn, this.toggleBtn, this.informBtn
			]),
			this.msgEl,
			E('div', {
				'style': 'color:#777;font-size:92%'
			}, '说明：“立即上报”通过 easycwmpd 的 ubus 接口（对象 tr069）发送 Connection Request 事件，只有服务运行中且已在 ACS 侧注册时才会真正连上 ACS。')
		]);
	},

	renderLogPanel: function() {
		var self = this;

		this.logEl = E('pre', {
			'class': 'cbi-code',
			'style': 'max-height:320px;overflow:auto;white-space:pre-wrap;word-break:break-all;margin:0;padding:8px;background:#f7f7f7;border:1px solid #e0e0e0;font-size:12px;line-height:1.45'
		}, '点击“刷新日志”加载最近 200 条 easycwmp 相关系统日志');

		this.logBtn = this.makeButton('刷新日志', 'cbi-button-neutral', function() { self.refreshLogs(); });

		return E('div', { 'class': 'cbi-section' }, [
			E('h3', {}, '运行日志'),
			E('div', {}, this.logBtn),
			this.logEl
		]);
	},

	render: function(data) {
		var m, s, o, self = this;

		self.status = data || null;

		m = new form.Map('easycwmp', 'EasyCwmp（TR-069 客户端）',
			'easycwmp 是 OpenWrt 上的 TR-069（CWMP）客户端，用于向运营商 ACS 进行心跳上报和远程管理。修改后点击“保存并应用”会自动重启服务使配置生效。');

		/* ---- local ---- */
		s = m.section(form.TypedSection, 'local', '基本设置');
		s.anonymous = true;

		o = s.option(form.Flag, 'enable', '启用 EasyCwmp');
		o.default = '0';
		o.rmempty = false;
		o.description = '关闭后 easycwmpd 进程不会启动；开启后需保证下面的上报接口和 ACS 地址正确';

		o = s.option(form.Value, 'interface', '上报接口');
		o.default = 'eth0';
		o.rmempty = false;
		o.placeholder = 'eth0 / br-lan / wan';
		o.description = 'TR-069 报文发出所使用的网络接口名（在接口列表里，如 br-lan、wan、eth0）';

		o = s.option(form.Value, 'port', 'Connection Request 端口');
		o.default = '7547';
		o.datatype = 'port';
		o.rmempty = false;
		o.description = 'ACS 主动连接本设备的监听端口，默认 7547';

		o = s.option(form.ListValue, 'authentication', '认证方式');
		o.value('Digest', 'Digest（默认）');
		o.value('Basic', 'Basic');
		o.default = 'Digest';
		o.rmempty = false;

		o = s.option(form.Value, 'username', '本地用户名');
		o.default = 'easycwmp';

		o = s.option(form.Value, 'password', '本地密码');
		o.password = true;

		o = s.option(form.Value, 'provisioning_code', 'Provisioning Code');
		o.description = '可选，部分 ACS 要求配置';

		o = s.option(form.ListValue, 'logging_level', '日志级别');
		o.value('0', '0 - 仅严重错误');
		o.value('1', '1 - 警告');
		o.value('2', '2 - 提示');
		o.value('3', '3 - 信息（默认）');
		o.value('4', '4 - 调试');
		o.default = '3';
		o.rmempty = false;

		/* ---- acs ---- */
		s = m.section(form.TypedSection, 'acs', 'ACS 服务器设置');
		s.anonymous = true;

		o = s.option(form.Value, 'url', 'ACS 地址（URL）');
		o.placeholder = 'http://acs.example.com:8080/acs';
		o.rmempty = false;
		o.description = '运营商的 TR-069 ACS 地址，例如 http://acs.example.com:8080/acs';

		o = s.option(form.Value, 'username', 'ACS 用户名');

		o = s.option(form.Value, 'password', 'ACS 密码');
		o.password = true;

		o = s.option(form.Flag, 'periodic_enable', '启用周期上报');
		o.default = '1';
		o.rmempty = false;

		o = s.option(form.Value, 'periodic_interval', '周期上报间隔（秒）');
		o.default = '100';
		o.datatype = 'uinteger';
		o.rmempty = false;

		o = s.option(form.Value, 'periodic_time', '周期上报起始时间');
		o.default = '0001-01-01T00:00:00Z';
		o.description = 'UTC 时间，格式如 0001-01-01T00:00:00Z（默认表示从启动后开始计时）';

		o = s.option(form.Value, 'parameter_key', 'ParameterKey（高级）');
		o.description = '一般留空，由 ACS 下发配置时维护';

		/* ---- device ---- */
		s = m.section(form.TypedSection, 'device', '设备信息（上报给 ACS）');
		s.anonymous = true;

		o = s.option(form.Value, 'manufacturer', '厂商（Manufacturer）');
		o.description = 'easycwmpd 启动时会用 /etc/device_info 的 DEVICE_MANUFACTURER 覆盖此项';

		o = s.option(form.Value, 'oui', 'OUI');
		o.description = '6 位十六进制厂商代码，如运营商原光猫一致';

		o = s.option(form.Value, 'product_class', '产品型号（ProductClass）');
		o.description = '启动时会用 /etc/device_info 的 DEVICE_PRODUCT 覆盖此项';

		o = s.option(form.Value, 'serial_number', '序列号（SerialNumber）');
		o.description = '用于在 ACS 侧标识设备，建议与宽带账号或原光猫的序列号保持一致';

		o = s.option(form.Value, 'hardware_version', '硬件版本');
		o.description = '启动时会用 /etc/device_info 的 DEVICE_REVISION 覆盖此项';

		o = s.option(form.Value, 'software_version', '软件版本');
		o.description = '启动时会用 /etc/openwrt_version 覆盖此项';

		return m.render().then(function(mapEl) {
			var statusPanel = self.renderStatusPanel();
			var logPanel = self.renderLogPanel();

			self.updateStatus();
			self.refreshStatus();
			self.refreshLogs();

			poll.add(function() {
				return self.refreshStatus();
			}, 10);

			return E('div', {}, [ statusPanel, mapEl, logPanel ]);
		});
	}
});
