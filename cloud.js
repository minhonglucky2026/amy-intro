/* FantaNex · 访客留言 — 接入 WorkBuddy 云数据库（guestbook 表）
 * 纯静态站点，无构建步骤：SDK 以 CDN <script> 形式加载，全局对象 WorkBuddyCloud。
 * 只使用公开配置初始化一次客户端；留言为公开可读、允许匿名写入。 */
(function () {
  'use strict';

  var cfg = window.WORKBUDDY_CLOUD_CONFIG || {};
  var SDK = window.WorkBuddyCloud;
  var form = document.getElementById('gbForm');
  var list = document.getElementById('gbList');
  var statusEl = document.getElementById('gbStatus');
  var nameEl = document.getElementById('gbName');
  var msgEl = document.getElementById('gbMsg');
  var submitBtn = document.getElementById('gbSubmit');

  function setStatus(text, kind) {
    if (!statusEl) return;
    statusEl.textContent = text || '';
    statusEl.setAttribute('data-kind', kind || '');
  }

  // 把错误码/文案归类为清晰的用户提示，避免静默失败
  function friendlyError(err) {
    var code = err && err.code;
    var msg = (err && err.message) || '';
    if (code === '42P01') return '留言服务尚未就绪，请稍后再试。';
    if (code === '42501') return '当前没有留言权限，请稍后再试。';
    if (code === '23505') return '这条留言已存在，请勿重复提交。';
    if (/401|credential|unauthor|permission/i.test(msg)) return '服务暂时无法验证身份，请稍后再试。';
    if (/quota|limit|exhaust|429|billing/i.test(msg)) return '服务额度暂时不足，请稍后再试。';
    if (/network|fetch|timeout|failed/i.test(msg)) return '网络连接失败，请检查网络后重试。';
    return msg ? ('提交失败：' + msg) : '提交失败，请稍后再试。';
  }

  function fmtTime(iso) {
    var d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    try {
      return d.toLocaleString('zh-CN', {
        year: 'numeric', month: '2-digit', day: '2-digit',
        hour: '2-digit', minute: '2-digit'
      });
    } catch (e) { return iso; }
  }

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function render(rows) {
    if (!list) return;
    if (!rows || !rows.length) {
      list.innerHTML = '<p class="gb-empty">还没有留言，来说第一句吧。</p>';
      return;
    }
    list.innerHTML = rows.map(function (r) {
      return '<article class="gb-item">' +
        '<div class="gb-meta"><strong>' + esc(r.name) + '</strong><time>' + esc(fmtTime(r.created_at)) + '</time></div>' +
        '<p>' + esc(r.message) + '</p>' +
        '</article>';
    }).join('');
  }

  if (!form || !list) return; // 当前页面没有留言区

  if (!SDK || !cfg.endpoint || !cfg.publishableKey) {
    setStatus('留言服务未能加载，请刷新页面重试。', 'error');
    if (submitBtn) submitBtn.disabled = true;
    return;
  }

  var cloud;
  try {
    cloud = SDK.createWorkBuddyCloud({
      endpoint: cfg.endpoint,
      oauthRelayBaseUrl: cfg.oauthRelayBaseUrl,
      publishableKey: cfg.publishableKey
    });
  } catch (e) {
    setStatus('留言服务初始化失败，请刷新页面重试。', 'error');
    if (submitBtn) submitBtn.disabled = true;
    return;
  }

  function loadMessages() {
    return cloud.database
      .from('guestbook')
      .select('id, name, message, created_at')
      .order('created_at', { ascending: false })
      .limit(50)
      .then(function (res) {
        if (res.error) throw res.error;
        render(res.data || []);
      })
      .catch(function (err) { setStatus(friendlyError(err), 'error'); });
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var name = (nameEl.value || '').trim();
    var message = (msgEl.value || '').trim();
    if (!name || !message) {
      setStatus('请填写称呼和留言内容。', 'error');
      return;
    }
    if (submitBtn) submitBtn.disabled = true;
    setStatus('正在提交…', '');

    cloud.database.from('guestbook')
      .insert({ name: name, message: message })
      .select('id, name, message, created_at')
      .then(function (res) {
        if (res.error) throw res.error;
        if (!res.data || !res.data.length) throw new Error('empty');
        msgEl.value = '';
        setStatus('留言已发布，谢谢！', 'ok');
        return loadMessages();
      })
      .catch(function (err) {
        setStatus(friendlyError(err), 'error');
      })
      .then(function () {
        if (submitBtn) submitBtn.disabled = false;
      });
  });

  // 首次加载留言列表（云端读取验证入口）
  loadMessages();
})();
