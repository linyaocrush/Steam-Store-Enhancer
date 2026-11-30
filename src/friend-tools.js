  async function runFriendComments({ recipients, signal, send, wait, update = () => {} }) {
    const entries = recipients.map(recipient => ({ ...recipient, state: 'unsent' }));
    let reason = '';
    for (let index = 0; index < entries.length; index++) {
      if (signal.aborted) { reason = t('已停止后续发送'); break; }
      const entry = entries[index];
      entry.state = 'pending'; update(entries);
      try {
        await send(entry, signal);
        entry.state = 'sent';
      } catch (error) {
        entry.error = error.message || t('请求失败');
        const uncertain = ['timeout', 'network', 'aborted', 'invalid-response'].includes(error.kind) || (error.kind === 'http' && error.status >= 500);
        entry.state = uncertain ? 'unconfirmed' : 'failed';
        if ([403, 429].includes(error.status)) reason = t('Steam 返回 HTTP {status}，已停止后续发送，请检查权限或等待限流解除', { status: error.status });
        else if (uncertain) reason = t('请求结果待确认，已停止后续发送；请核对个人主页，勿直接重发');
      }
      update(entries);
      if (reason) break;
      if (index + 1 < entries.length && !await wait(4000, signal)) { reason = t('已停止后续发送'); break; }
    }
    return { entries, reason: reason || t('处理完成') };
  }

  function initializeFriendTools() {
    const log = diagnostics.scope('friends');
    if (location.hostname !== 'steamcommunity.com' || !/\/friends\/?$/i.test(location.pathname)) {
      log.debug('initialize.skip', '当前页面不启用好友工具'); return;
    }
    log.info('initialize', '留言、分组与统计已启用');
    const scope = createFeatureScope('friends');

    const ROOT_ID = 'sse-friend-tools';
    const style = document.createElement('style');
    style.textContent = `
      #${ROOT_ID}{box-sizing:border-box;clear:both;width:100%;margin:12px 0;padding:16px;background:#171a21;border:1px solid #456078;border-radius:6px;color:#c6d4df;font:13px/1.5 Arial,sans-serif}
      #${ROOT_ID} .sse-friend-tabs{display:flex;gap:8px;border-bottom:1px solid #34465a;margin-bottom:14px;padding-bottom:8px}#${ROOT_ID} [role=tab][aria-selected=true]{color:#fff;background:#356583}#${ROOT_ID} [hidden]{display:none!important}
      #search_results .sse-friend-select{position:absolute;right:8px;top:8px;z-index:5;width:18px;height:18px;accent-color:#67c1f5;cursor:pointer}
      #${ROOT_ID} h2{flex:none;font-size:15px;margin:0 0 6px;color:#fff}#${ROOT_ID} .sse-friend-description{flex:none;margin-bottom:8px;color:#acb2b8}#${ROOT_ID} textarea{box-sizing:border-box;width:100%;min-height:72px;resize:vertical;padding:8px;background:#0f141b;border:1px solid #34465a;border-radius:3px;color:#fff;font:inherit}
      #${ROOT_ID} .sse-friend-actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:8px}#${ROOT_ID} button{border:0;border-radius:3px;padding:7px 10px;background:#27465c;color:#d8efff;cursor:pointer}#${ROOT_ID} button:disabled{opacity:.5;cursor:default}
      #${ROOT_ID} .sse-friend-groups{flex:none;padding:8px;border-top:1px solid #34465a;border-bottom:1px solid #34465a}#${ROOT_ID} .sse-friend-groups strong{display:block;margin-bottom:4px;color:#fff}#${ROOT_ID} .sse-friend-groups input,#${ROOT_ID} .sse-friend-groups select{box-sizing:border-box;max-width:100%;min-width:0;padding:6px;background:#0f141b;border:1px solid #34465a;color:#d7e8f2}#${ROOT_ID} .sse-friend-groups [role=status]{margin-top:4px}
      #${ROOT_ID} .sse-friend-stats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin:8px 0;padding:8px 0;border-block:1px solid #34465a}#${ROOT_ID} .sse-friend-stat{min-width:0;color:#acb2b8;font-size:11px}#${ROOT_ID} .sse-friend-stat strong{display:block;color:#d7e8f2;font-size:16px}
      #${ROOT_ID} [role=status]{flex:none;display:block;min-height:24px;max-height:120px;overflow:auto;margin-top:8px;padding:7px;background:#0f141b;border-left:3px solid #67c1f5;white-space:pre-wrap;color:#d7e8f2;font-size:12px}
      #manage_friends.manage_friends_panel{box-sizing:border-box;width:100%;margin:12px 0;padding:16px;background:#171a21;border:1px solid #456078;border-radius:6px;color:#c6d4df;font:13px/1.5 Arial,sans-serif}
      #manage_friends.manage_friends_panel>.row{display:flex;align-items:center;flex-wrap:wrap;gap:10px;margin:0;padding:6px 0}#manage_friends.manage_friends_panel .row>.row{display:inline-flex;align-items:center;flex-wrap:wrap;gap:8px}
      #manage_friends .dimmed{color:#acb2b8}#manage_friends .selection_type{display:inline-block;margin:0;padding:4px 9px;background:#27465c;border-radius:3px;color:#d8efff;cursor:pointer}#manage_friends .selection_type a{color:inherit;text-decoration:none}#manage_friends .selection_type:hover{background:#356583;color:#fff}
      #manage_friends .manage_friend_actions_ctn{display:flex;align-items:center;flex-wrap:wrap;gap:8px;margin:0}#manage_friends .manage_action.btnv6_lightblue_blue{box-sizing:border-box;display:inline-flex;align-items:center;margin:0;padding:7px 10px;border:0;border-radius:3px;background:#27465c;color:#d8efff!important;font:13px/1.5 Arial,sans-serif;text-transform:none;box-shadow:none;cursor:pointer}#manage_friends .manage_action.btnv6_lightblue_blue>span{padding:0;background:none;color:inherit;font:inherit}#manage_friends .manage_action.btnv6_lightblue_blue:hover{background:#356583;color:#fff!important}#manage_friends .manage_action .ttip{color:#9ed8f5}
      #manage_friends .selected_msg{margin:0;padding:5px 8px;border-radius:3px;background:#0f141b;color:#d7e8f2}#manage_friends .selected_msg.error{color:#f29b9b}#manage_friends #selected_count{font-weight:bold;color:#67c1f5}#manage_friends .hidden{display:none!important}
    `;
    document.head.appendChild(style);
    scope.own(() => style.remove());

    const root = createElement('section');
    root.id = ROOT_ID;
    root.lang = i18n.language;
    root.setAttribute('aria-label', t('好友批量留言'));
    const title = createElement('h2', t('好友批量留言'));
    const description = createElement('div', t('勾选下方已加载的好友，向其个人主页发送评论。'), 'sse-friend-description');
    const stats = createElement('div', undefined, 'sse-friend-stats');
    const statItems = ['已加载好友', '在线好友', '自定义分组'].map(label => t(label));
    const statValues = statItems.map(label => {
      const item = createElement('div', undefined, 'sse-friend-stat');
      item.append(createElement('span', label), createElement('strong', '0'));
      stats.appendChild(item);
      return item.lastElementChild;
    });
    const groupSection = createElement('div', undefined, 'sse-friend-groups');
    const groupHeading = createElement('strong', t('自定义好友分组'));
    const groupControls = createElement('div', undefined, 'sse-friend-actions');
    const groupName = createElement('input');
    groupName.type = 'text';
    groupName.maxLength = 40;
    groupName.placeholder = t('新分组名称');
    groupName.setAttribute('aria-label', t('新分组名称'));
    const createGroup = createElement('button', t('创建分组'));
    createGroup.type = 'button';
    const groupSelect = createElement('select');
    groupSelect.setAttribute('aria-label', t('选择分组'));
    const addToGroup = createElement('button', t('将已选好友加入分组'));
    addToGroup.type = 'button';
    const removeFromGroup = createElement('button', t('从分组移除已选好友'));
    removeFromGroup.type = 'button';
    const deleteGroup = createElement('button', t('删除分组'));
    deleteGroup.type = 'button';
    groupControls.append(groupName, createGroup, groupSelect, addToGroup, removeFromGroup, deleteGroup);
    const groupList = createElement('div', undefined, 'sse-friend-actions');
    const groupStatus = createElement('div');
    groupStatus.setAttribute('role', 'status');
    groupSection.append(groupHeading, groupControls, groupList, groupStatus);
    const message = createElement('textarea');
    message.placeholder = t('输入要发送的评论');
    message.setAttribute('aria-label', t('评论内容'));
    const selectionCount = createElement('span', t('已选 {count} 位', { count: 0 }));
    const actions = createElement('div', undefined, 'sse-friend-actions');
    const send = createElement('button', t('发送给已选好友'));
    send.type = 'button';
    const stop = createElement('button', t('停止后续发送'));
    stop.type = 'button'; stop.disabled = true;
    let commentTask = null;
    stop.addEventListener('click', () => { commentTask?.abort(); stop.disabled = true; });
    scope.own(() => commentTask?.abort());
    const status = createElement('div');
    status.setAttribute('role', 'status');
    status.setAttribute('aria-live', 'polite');
    status.textContent = t('就绪。勾选好友并填写评论后发送。');
    actions.append(send, stop);
    const tabs = createElement('div', undefined, 'sse-friend-tabs');
    tabs.setAttribute('role', 'tablist');
    tabs.setAttribute('aria-label', t('好友工具'));
    const commentPanel = createElement('div');
    commentPanel.append(message, actions, status);
    const statsPanel = createElement('div');
    statsPanel.append(createElement('div', t('仅统计当前页面已加载的好友。')), stats);
    const panels = [commentPanel, groupSection, statsPanel];
    const labels = ['留言', '留言设置', '数据分析'].map(label => t(label));
    for (let index = 0; index < panels.length; index++) {
      const panel = panels[index];
      const tab = createElement('button', labels[index]);
      tab.type = 'button';
      tab.id = `${ROOT_ID}-tab-${index}`;
      panel.id = `${ROOT_ID}-panel-${index}`;
      panel.setAttribute('role', 'tabpanel');
      panel.setAttribute('aria-labelledby', tab.id);
      tab.setAttribute('role', 'tab');
      tab.setAttribute('aria-controls', panel.id);
      tab.setAttribute('aria-selected', String(index === 0));
      panel.hidden = index !== 0;
      tab.addEventListener('click', () => {
        log.debug('tabs.select', '切换好友工具标签', { tab: labels[index] });
        panels.forEach((item, position) => {
          item.hidden = position !== index;
          tabs.children[position].setAttribute('aria-selected', String(position === index));
        });
      });
      tabs.appendChild(tab);
    }
    root.append(title, description, selectionCount, tabs, ...panels);
    const managePanel = document.querySelector('#manage_friends');
    const nativeList = document.querySelector('#search_results');
    if (managePanel) managePanel.after(root);
    else if (nativeList) nativeList.before(root);
    else { log.warn('panel.missing', '未找到好友管理面板或好友列表'); return; }
    log.debug('panel.mount', '好友工具已挂载', { nativeManagement: Boolean(managePanel) });
    scope.own(() => root.remove());

    // Steam only adds `.selectable` while its native management mode is active.
    // Scan stable identity-bearing friend cards so normal mode remains selectable too.
    const getFriendRows = () => [...document.querySelectorAll('#search_results [data-steamid]')]
      .filter(row => /^\d{17}$/.test(row.dataset.steamid || ''));
    const page = typeof unsafeWindow === 'undefined' ? window : unsafeWindow;
    const accountId = String(page.g_steamID || page.UserConfig?.steamid || 'anonymous');
    const GROUP_STORAGE_KEY = `sse_friend_groups_v1_${accountId}`;
    let groups = GM_getValue(GROUP_STORAGE_KEY, {});
    if (!groups || typeof groups !== 'object' || Array.isArray(groups)) groups = {};
    log.debug('groups.load', '本地分组已加载', { count: Object.keys(groups).length });

    function saveGroups() { GM_setValue(GROUP_STORAGE_KEY, groups); log.debug('groups.save', '本地分组已保存', { count: Object.keys(groups).length }); }
    function renderGroups() {
      const selectedGroup = groupSelect.value;
      groupSelect.replaceChildren(createElement('option', t('选择分组')));
      for (const name of Object.keys(groups)) {
        const option = createElement('option', name);
        option.value = name;
        groupSelect.appendChild(option);
      }
      if (groups[selectedGroup]) groupSelect.value = selectedGroup;
      groupList.replaceChildren();
      for (const [name, members] of Object.entries(groups)) {
        const item = createElement('div', `${name} (${members.length})`);
        item.title = members.join(', ');
        groupList.appendChild(item);
      }
    }
    function renderFriends() {
      const friends = getFriendRows();
      log.debug('friends.scan', '扫描已加载好友', { count: friends.length });
      for (const friend of friends) {
        const steamId = friend.dataset.steamid;
        const name = friend.querySelector('.friend_block_content')?.textContent.trim().split('\n')[0] || steamId;
        const nativeCheckbox = friend.querySelector('.select_friend_checkbox');
        let checkbox = friend.querySelector('.sse-friend-select');
        if (isCheckboxVisible(nativeCheckbox)) {
          checkbox?.remove();
          checkbox = nativeCheckbox;
        } else if (!checkbox) {
          checkbox = createElement('input');
          checkbox.type = 'checkbox';
          checkbox.className = 'sse-friend-select';
          if (window.getComputedStyle?.(friend).position === 'static') friend.style.position = 'relative';
          checkbox.addEventListener('click', event => event.stopPropagation());
          friend.appendChild(checkbox);
        }
        checkbox.setAttribute('aria-label', t('选择 {name}', { name }));
      }
      description.textContent = t('勾选要发送评论的好友。');
      updateSelectionCount();
      updateFriendStats();
    }
    function updateFriendStats() {
      const friends = getFriendRows();
      const online = friends.filter(friend => /online|state_online/i.test(`${friend.className} ${friend.querySelector('.friend_block_status')?.className || ''}`)).length;
      statValues[0].textContent = String(friends.length);
      statValues[1].textContent = String(online);
      statValues[2].textContent = String(Object.keys(groups).length);
      log.debug('statistics.update', '好友统计已更新', { loaded: friends.length, online, groups: Object.keys(groups).length });
    }
    function updateSelectionCount() {
      selectionCount.textContent = t('已选 {count} 位', { count: getSelectedFriends().length });
      log.debug('selection.update', '好友选择已更新', { selected: getSelectedFriends().length });
    }
    function isCheckboxVisible(checkbox) {
      if (!checkbox || checkbox.hidden) return false;
      const style = window.getComputedStyle?.(checkbox);
      if (style && (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0)) return false;
      return typeof checkbox.getClientRects !== 'function' || checkbox.getClientRects().length > 0;
    }
    function checkboxFor(friend) {
      const nativeCheckbox = friend.querySelector('.select_friend_checkbox');
      return isCheckboxVisible(nativeCheckbox) ? nativeCheckbox : friend.querySelector('.sse-friend-select');
    }
    const getSelectedFriends = () => {
      return getFriendRows().filter(row => checkboxFor(row)?.checked);
    };
    const getSessionId = () => {
      const page = typeof unsafeWindow === 'undefined' ? window : unsafeWindow;
      return page.g_sessionID || document.querySelector('input[name="sessionid"]')?.value || '';
    };

    renderFriends();
    renderGroups();
    const friendList = document.querySelector('#search_results');
    if (friendList) {
      scope.listen(friendList, 'change', updateSelectionCount);
      let refreshTimer = null;
      const observer = new MutationObserver(() => {
        if (refreshTimer) return;
        refreshTimer = scope.timeout(() => {
          refreshTimer = null;
          renderFriends();
        }, 250);
      });
      observer.observe(friendList, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'data-steamid'] });
      scope.own(() => observer.disconnect());
      log.debug('observer.ready', '好友列表动态监听已启用');
    }
    createGroup.addEventListener('click', () => {
      const name = groupName.value.trim();
      if (!name) { groupStatus.textContent = t('请输入分组名称。'); groupName.focus(); return; }
      if (groups[name]) { groupStatus.textContent = t('该分组已存在。'); return; }
      groups[name] = [];
      groupName.value = '';
      saveGroups();
      renderGroups();
      updateFriendStats();
      groupSelect.value = name;
      groupStatus.textContent = t('已创建分组“{name}”。', { name });
      log.info('groups.create', '已创建本地分组');
    });
    addToGroup.addEventListener('click', () => {
      const name = groupSelect.value;
      const friends = getSelectedFriends();
      if (!groups[name]) { groupStatus.textContent = t('请先选择一个分组。'); return; }
      if (!friends.length) { groupStatus.textContent = t('请先勾选要加入分组的好友。'); return; }
      const members = new Set(groups[name]);
      for (const friend of friends) members.add(friend.dataset.steamid);
      groups[name] = [...members];
      saveGroups();
      renderGroups();
      updateFriendStats();
      groupSelect.value = name;
      groupStatus.textContent = t('已将 {count} 位好友加入“{name}”。', { count: friends.length, name });
      log.info('groups.add', '已加入本地分组', { count: friends.length });
    });
    removeFromGroup.addEventListener('click', () => {
      const name = groupSelect.value;
      const friends = getSelectedFriends();
      if (!groups[name]) { groupStatus.textContent = t('请先选择一个分组。'); return; }
      if (!friends.length) { groupStatus.textContent = t('请先勾选要移出分组的好友。'); return; }
      const selectedIds = new Set(friends.map(friend => friend.dataset.steamid));
      const before = groups[name].length;
      groups[name] = groups[name].filter(id => !selectedIds.has(id));
      saveGroups();
      renderGroups();
      updateFriendStats();
      groupSelect.value = name;
      groupStatus.textContent = t('已从“{name}”移除 {count} 位好友。', { name, count: before - groups[name].length });
      log.info('groups.remove', '已从本地分组移除好友', { count: before - groups[name].length });
    });
    deleteGroup.addEventListener('click', () => {
      const name = groupSelect.value;
      if (!groups[name]) { groupStatus.textContent = t('请先选择一个分组。'); return; }
      if (!window.confirm(t('确定删除好友分组“{name}”？', { name }))) return;
      delete groups[name];
      saveGroups();
      renderGroups();
      updateFriendStats();
      groupStatus.textContent = t('已删除分组“{name}”。', { name });
      log.info('groups.delete', '已删除本地分组');
    });

    send.addEventListener('click', async () => {
      if (commentTask) return;
      const friends = getSelectedFriends().map(friend => ({ steamId: friend.dataset.steamid,
        name: friend.querySelector('.friend_block_content')?.textContent.trim().split('\n')[0] || friend.dataset.steamid }));
      const comment = message.value.trim();
      const sessionId = getSessionId();
      if (!friends.length) { log.debug('comments.validate', '未选择好友'); status.textContent = t('请先在 Steam 好友列表中选择至少一位好友。'); return; }
      if (!comment) { log.debug('comments.validate', '未填写评论'); status.textContent = t('请输入评论内容。'); message.focus(); return; }
      if (new TextEncoder().encode(comment).length > 1000) { log.warn('comments.validate', '评论超出字节限制'); status.textContent = t('评论超过 Steam 的 1000 字节限制。'); return; }
      if (!sessionId) { log.warn('comments.validate', '未读取到 Steam 会话'); status.textContent = t('未能读取 Steam 会话，请刷新好友页面后重试。'); return; }
      if (!window.confirm(t('将向 {count} 位已选好友的个人主页发送相同评论。此操作无法撤回，继续吗？', { count: friends.length }))) { log.debug('comments.cancel', '用户取消批量留言'); return; }

      send.disabled = true;
      stop.disabled = false;
      const controller = commentTask = new AbortController();
      const task = log.begin('comments.send', { count: friends.length }, 'info');
      status.textContent = t('已确认，准备向 {count} 位好友发送……', { count: friends.length });
      const labels = { sent: t('已发送'), failed: t('失败'), unconfirmed: t('待确认'), unsent: t('未发送'), pending: t('正在发送') };
      const show = (entries, reason) => {
        status.textContent = (reason || t('处理中')) + ': ' + ['sent', 'failed', 'unconfirmed', 'unsent'].map(state => `${labels[state]} ${entries.filter(entry => entry.state === state).length}`).join(i18n.listSeparator) +
          '\n' + entries.map(entry => `${labels[entry.state]} ${entry.name} (${entry.steamId})${entry.error ? '：' + entry.error : ''}`).join('\n');
      };
      try {
        const result = await runFriendComments({ recipients: friends, signal: controller.signal, update: entries => show(entries),
          wait: (delay, signal) => scope.wait(delay, signal), send: async (friend, signal) => {
            const body = new URLSearchParams({ comment, count: '6', sessionid: sessionId });
            const { data: result } = await fetchJson(`/comment/Profile/post/${friend.steamId}/-1/`, {
              method: 'POST', credentials: 'same-origin', signal,
              headers: { 'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8' }, body
            });
            if (![true, 1, '1'].includes(result?.success)) throw new Error(result?.error || t('Steam 未确认留言成功'));
          } });
        show(result.entries, result.reason);
        task.end('批量留言处理结束', { sent: result.entries.filter(entry => entry.state === 'sent').length,
          failed: result.entries.filter(entry => entry.state === 'failed').length, unconfirmed: result.entries.filter(entry => entry.state === 'unconfirmed').length });
      } catch (error) {
        task.fail(error);
        status.textContent = t('批量发送中断：{error}', { error: error.message || String(error) });
      } finally {
        send.disabled = false;
        stop.disabled = true;
        if (commentTask === controller) commentTask = null;
      }
    });
  }
