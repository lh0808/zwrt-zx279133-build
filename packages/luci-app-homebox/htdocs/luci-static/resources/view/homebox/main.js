'use strict';
'require view';
'require form';
'require fs';
'require poll';

var HELPER = '/usr/libexec/homebox-panel';

function helper(cmd) {
	return L.resolveDefault(fs.exec(HELPER, [ cmd ]), { code: -1, stdout: '', stderr: '' });
}

function parseStatus(out) {
	var st = {
		running: false, enabled: false, pid: '-', port: '3300', host: '0.0.0.0',
		version: '-', rss: '-', bin: false
	};

	(out || '').split(/\n/).forEach(function(line) {
		var m = line.match(/^([a-z_]+)=(.*)$/);
		if (!m)
			return;
		switch (m[1]) {
		case 'running': st.running = (m[2] == '1'); break;
		case 'enabled': st.enabled = (m[2] == '1'); break;
		case 'pid': st.pid = m[2] || '-'; break;
		case 'port': st.port = m[2] || '3300'; break;
		case 'host': st.host = m[2] || '0.0.0.0'; break;
		case 'version': st.version = m[2] || '-'; break;
		case 'rss': st.rss = m[2] || '-'; break;
		case 'bin': st.bin = (m[2] == '1'); break;
		}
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
		return E('button', {
			'type': 'button',
			'class': 'btn cbi-button ' + style,
			'style': 'margin:0 8px 8px 0',
			'click': function(ev) {
				ev.preventDefault();
				handler();
			}
		}, label);
	},

	refreshStatus: function() {
		var self = this;

		return helper('status').then(function(res) {
			self.status = parseStatus(res.stdout);
			self.updateStatus();
		});
	},

	updateStatus: function() {
		var st = this.status || { running: false, enabled: false, pid: '-', port: '3300', host: '0.0.0.0', version: '-', rss: '-', bin: false };

		if (this.badgeEl) {
			this.badgeEl.textContent = st.running ? '运行中' : '已停止';
			this.badgeEl.style.color = st.running ? '#2e7d32' : '#c62828';
			this.badgeEl.style.fontWeight = 'bold';
		}
		if (this.pidEl)
			this.pidEl.textContent = st.running ? st.pid : '-';
		if (this.enabledEl)
			this.enabledEl.textContent = st.enabled ? '已开启' : '未开启';
		if (this.addrEl)
			this.addrEl.textContent = st.host + ':' + st.port;
		if (this.rssEl)
			this.rssEl.textContent = st.running ? st.rss : '-';
		if (this.verEl)
			this.verEl.textContent = st.bin ? st.version : '未安装 /usr/bin/homebox';

		if (this.startBtn)
			this.startBtn.disabled = !!st.running || !st.bin;
		if (this.stopBtn)
			this.stopBtn.disabled = !st.running;
		if (this.restartBtn)
			this.restartBtn.disabled = !st.running;
		if (this.toggleBtn)
			this.toggleBtn.textContent = st.enabled ? '取消开机自启' : '设为开机自启';

		if (this.openEl) {
			var hn = window.location.hostname || '192.168.1.1';
			var h = (st.host == '0.0.0.0' || st.host == '::') ? hn : st.host;
			this.openEl.href = 'http://' + h + ':' + st.port + '/';
			this.openEl.style.opacity = st.running ? '1' : '0.45';
			this.openEl.style.pointerEvents = st.running ? 'auto' : 'none';
		}
	},

	runAction: function(action, okText) {
		var self = this;

		if (this.busy)
			return Promise.resolve();

		this.busy = true;
		this.setMessage('正在执行：' + okText + ' …');

		return helper(action).then(function(res) {
			self.busy = false;

			var out = (res.stdout || '').trim();
			if (res.code && res.code != 0) {
				var detail = ((res.stdout || '') + '\n' + (res.stderr || '')).trim();
				self.setMessage(okText + ' 失败' + (detail ? '：' + detail : '（返回码 ' + res.code + '）'));
			}
			else {
				self.setMessage(okText + ' 完成');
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
			self.logEl.textContent = text || '（暂无 homebox 相关日志）';
			self.logEl.scrollTop = self.logEl.scrollHeight;
		});
	},

	renderStatusPanel: function() {
		var self = this;

		this.badgeEl = E('span', {}, '检测中…');
		this.pidEl = E('span', {}, '-');
		this.enabledEl = E('span', {}, '-');
		this.addrEl = E('span', {}, '-');
		this.rssEl = E('span', {}, '-');
		this.verEl = E('span', {}, '-');

		this.startBtn = this.makeButton('启动服务', 'cbi-button-apply', function() { self.runAction('start', '启动服务'); });
		this.stopBtn = this.makeButton('停止服务', 'cbi-button-reset', function() { self.runAction('stop', '停止服务'); });
		this.restartBtn = this.makeButton('重启服务', 'cbi-button-action', function() { self.runAction('restart', '重启服务'); });
		this.toggleBtn = this.makeButton('设为开机自启', 'cbi-button-neutral', function() {
			var enabled = !!(self.status && self.status.enabled);
			self.runAction(enabled ? 'disable' : 'enable', enabled ? '取消开机自启' : '设置开机自启');
		});

		this.openEl = E('a', {
			'class': 'btn cbi-button cbi-button-apply',
			'style': 'margin:0 8px 8px 0;text-decoration:none',
			'target': '_blank',
			'rel': 'noopener',
			'href': '#'
		}, '打开测速页面 ↗');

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
				row('监听地址', this.addrEl),
				row('内存占用', this.rssEl),
				row('程序版本', this.verEl)
			]),
			E('div', { 'style': 'margin-top:10px' }, [
				this.startBtn, this.stopBtn, this.restartBtn, this.toggleBtn, this.openEl
			]),
			this.msgEl,
			E('div', {
				'style': 'color:#777;font-size:92%'
			}, '说明：HomeBox 是局域网测速工具（Ping / 下载 / 上传压测），服务运行后点“打开测速页面”即可在浏览器里测速；端口和监听地址可在下方修改。')
		]);
	},

	renderLogPanel: function() {
		var self = this;

		this.logEl = E('pre', {
			'class': 'cbi-code',
			'style': 'max-height:280px;overflow:auto;white-space:pre-wrap;word-break:break-all;margin:0;padding:8px;background:#f7f7f7;border:1px solid #e0e0e0;font-size:12px;line-height:1.45'
		}, '点击“刷新日志”加载最近 120 条 homebox 相关系统日志');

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

		m = new form.Map('homebox', 'HomeBox（家庭测速）',
			'HomeBox 是运行在路由器上的局域网测速服务（Ping / 下载 / 上传压测）。默认监听 0.0.0.0:3300，浏览器打开 http://路由器IP:3300 即可测速。修改下方端口或监听地址后点击“保存并应用”，服务运行中会自动重启生效。');

		s = m.section(form.TypedSection, 'homebox', '服务设置');
		s.anonymous = true;

		o = s.option(form.Value, 'port', '监听端口');
		o.default = '3300';
		o.datatype = 'port';
		o.rmempty = false;
		o.placeholder = '3300';
		o.description = '浏览器访问 http://路由器IP:端口 使用的端口，默认 3300；修改后需保证端口未被其他服务占用';

		o = s.option(form.Value, 'host', '监听地址');
		o.default = '0.0.0.0';
		o.datatype = 'ipaddr';
		o.rmempty = false;
		o.placeholder = '0.0.0.0';
		o.description = '0.0.0.0 表示监听所有网卡（LAN 和 WAN 都能访问）；只允许内网访问建议填路由器 LAN IP（例如 192.168.1.1）；127.0.0.1 仅本机可访问';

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
