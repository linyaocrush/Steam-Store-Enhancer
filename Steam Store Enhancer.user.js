// ==UserScript==
// @name         Steam Store Enhancer
// @namespace   https://github.com/linyaocrush/Steam-Store-Enhancer
// @homepageURL  https://greasyfork.org/zh-CN/scripts/605911-steam-store-enhancer
// @homepageURL  https://github.com/linyaocrush/Steam-Store-Enhancer
// @downloadURL  https://raw.githubusercontent.com/linyaocrush/Steam-Store-Enhancer/main/Steam%20Store%20Enhancer.user.js
// @updateURL    https://raw.githubusercontent.com/linyaocrush/Steam-Store-Enhancer/main/Steam%20Store%20Enhancer.user.js
// @version      1.18.0
// @description  Steam 额外地区价格、汇率转换、悬停游戏详情、快速加购、愿望单及商店列表折扣倒计时、购物车批量管理与家庭库游戏标记。
// @description:en  Regional prices, currency conversion, game details on hover, quick add, sale countdowns, cart tools and Steam family library markers. Chinese, English and Japanese UI.
// @description:ja  地域別価格、通貨換算、ホバー時のゲーム詳細、カートへのクイック追加、セールの残り時間、カート管理、ファミリーライブラリの所有表示。中国語・英語・日本語に対応。
// @author       linyaocrush, marioplus, Chr_, Cliencer Goge, Miku39
// @license      AGPL-3.0
// @match        https://store.steampowered.com/*
// @match        https://steamcommunity.com/*
// @match        https://checkout.steampowered.com/checkout/*
// @run-at       document-idle
// @grant        GM_getValue
// @grant        GM_addValueChangeListener
// @grant        GM_removeValueChangeListener
// @grant        GM_setValue
// @grant        GM_setClipboard
// @grant        GM_deleteValue
// @grant        GM_cookie
// @grant        GM_info
// @grant        GM_registerMenuCommand
// @grant        GM_xmlhttpRequest
// @grant        unsafeWindow
// @connect      store.steampowered.com
// @connect      api.steampowered.com
// @connect      api.augmentedsteam.com
// @connect      raw.githubusercontent.com
// @connect      api.github.com
// @connect      cdn.jsdelivr.net
// @connect      fastly.jsdelivr.net
// ==/UserScript==

(function () {
  'use strict';

  // ---- i18n/messages.js ----
  // Source messages are the Chinese fallback. Keep placeholders identical in every locale.
  // Each row is [source / zh-CN, en, ja]. Do not translate Steam content or diagnostic logs here.
  const I18N_MESSAGES = [
    ['设置', 'Settings', '設定'],
    ['清除缓存', 'Clear cache', 'キャッシュを削除'],
    ['关闭', 'Close', '閉じる'],
    ['取消', 'Cancel', 'キャンセル'],
    ['已取消。', 'Cancelled.', 'キャンセルしました。'],
    ['已复制', 'Copied', 'コピーしました'],
    ['Steam Store Enhancer 设置', 'Steam Store Enhancer settings', 'Steam Store Enhancer の設定'],
    ['界面语言', 'Interface language', '表示言語'],
    ['自动（跟随浏览器）', 'Auto (browser language)', '自動（ブラウザーの言語）'],
    ['额外显示的地区', 'Additional price region', '追加価格の地域'],
    ['额外地区价格显示货币', 'Currency for regional prices', '地域別価格の表示通貨'],
    ['启用额外地区价格', 'Show regional prices', '地域別価格を表示'],
    ['启用价格转换', 'Enable currency conversion', '通貨換算を有効にする'],
    ['启用快速加购与购物车管理', 'Enable quick add and cart tools', 'クイック追加とカート管理を有効にする'],
    ['启用家庭库游戏标记', 'Mark games in the family library', 'ファミリーライブラリのゲームに印を付ける'],
    ['显示游戏受限状态', 'Show profile feature restrictions', 'プロフィール機能の制限を表示'],
    ['显示愿望单及商店列表折扣倒计时', 'Show sale countdowns in wishlists and store lists', 'ウィッシュリストとストア一覧にセールの残り時間を表示'],
    ['悬停时显示游戏详情', 'Show game details on hover', 'ホバー時にゲームの詳細を表示'],
    ['每隔 24 小时自动扫描家庭库', 'Scan the family library automatically every 24 hours', '24 時間ごとにファミリーライブラリを自動スキャン'],
    ['管理家庭库：扫描、贡献统计与最近购入', 'Family library: scan, contributions and recent purchases', 'ファミリーライブラリ：スキャン・提供状況・最近の購入'],
    ['价格转换目标地区', 'Target region for currency conversion', '通貨換算の対象地域'],
    ['日志等级', 'Log level', 'ログレベル'],
    ['debug · 全部步骤', 'debug · All steps', 'debug · すべての処理'],
    ['info · 运行概况', 'info · Activity summary', 'info · 動作の概要'],
    ['warn · 警告和错误', 'warn · Warnings and errors', 'warn · 警告とエラー'],
    ['error · 仅错误', 'error · Errors only', 'error · エラーのみ'],
    ['off · 关闭', 'off · Disabled', 'off · 無効'],
    ['复制诊断日志', 'Copy diagnostic logs', '診断ログをコピー'],
    ['更多设置', 'More settings', '詳細設定'],
    ['显示账号地区', 'Show account region', 'アカウントの地域を表示'],
    ['转换后的货币符号', 'Converted currency symbol', '換算後の通貨記号'],
    ['货币符号位置', 'Currency symbol position', '通貨記号の位置'],
    ['价格之前', 'Before the amount', '金額の前'],
    ['价格之后', 'After the amount', '金額の後'],
    ['汇率缓存有效期（小时）', 'Exchange rate cache lifetime (hours)', '為替レートのキャッシュ有効期間（時間）'],
    ['Steam 受限补查缓存有效期（天，1—365）', 'Steam restriction check cache lifetime (days, 1–365)', 'Steam 制限確認のキャッシュ有効期間（日、1～365）'],
    ['使用自定义汇率', 'Use a custom exchange rate', 'カスタム為替レートを使用'],
    ['自定义汇率（1 单位目标货币可兑换的原货币数量）', 'Custom rate (source currency units per 1 target currency unit)', 'カスタムレート（換算先通貨 1 単位に相当する元の通貨の数量）'],
    ['在市场首页禁用价格转换', 'Disable conversion on the Market home page', 'マーケットのトップページでは通貨換算を無効にする'],
    ['显示地区代码（例如 CN / US）', 'Show region codes (e.g. CN / US)', '地域コードを表示（例：CN / US）'],
    ['保存并刷新', 'Save and reload', '保存して再読み込み'],
    ['使用地区原币', 'Use the region’s original currency', '地域の元の通貨を使用'],
    ['日志复制失败，请重试。', 'Could not copy logs. Please try again.', 'ログをコピーできませんでした。もう一度お試しください。'],
    ['Steam 受限补查缓存有效期必须为 1—365 的整数天。', 'The Steam restriction cache lifetime must be a whole number of days from 1 to 365.', 'Steam 制限確認のキャッシュ有効期間は 1～365 の整数で指定してください。'],
    ['缓存有效期和启用后的自定义汇率必须为大于 0 的数字。', 'The cache lifetime and enabled custom rate must be numbers greater than 0.', 'キャッシュ有効期間と有効なカスタムレートには、0 より大きい数値を指定してください。'],
    ['保存失败，请重试。', 'Could not save. Please try again.', '保存できませんでした。もう一度お試しください。'],
    ['清除缓存失败，请查看脚本日志。', 'Could not clear the cache. Check the script logs.', 'キャッシュを削除できませんでした。スクリプトのログを確認してください。'],
    ['价格转换设置读取失败或已损坏，已恢复该模块默认设置。其他功能可继续使用。', 'Currency conversion settings could not be read or were damaged. This module has reverted to defaults; other features remain available.', '通貨換算の設定を読み込めないか、設定が破損しています。この機能を初期設定に戻しました。他の機能は引き続き使用できます。'],
    ['价格转换设置暂时无法保存，当前使用安全设置；请检查脚本管理器的存储权限。', 'Currency conversion settings could not be saved. Safe settings are in use; check your userscript manager’s storage permissions.', '通貨換算の設定を保存できません。安全な設定を使用しています。スクリプトマネージャーの保存権限を確認してください。'],
    ['南亚 - 美元', 'South Asia - USD', '南アジア - 米ドル'],
    ['独联体 - 美元', 'CIS - USD', 'CIS - 米ドル'],
    ['拉丁美洲 - 美元', 'Latin America - USD', 'ラテンアメリカ - 米ドル'],
    ['中东及北非 - 美元', 'Middle East and North Africa - USD', '中東・北アフリカ - 米ドル'],
    ['预计补齐 ', 'Est. completion ', '推定差額 '],
    ['整包 ', 'Full bundle ', 'バンドル全体 '],
    ['锁区', 'Region locked', '地域制限'],
    ['锁区 · 按当前地区 {country} 价格换算：{price}', 'Region locked · Converted from current region {country}: {price}', '地域制限 · 現在の地域 {country} の価格から換算：{price}'],
    ['锁区 · 当前地区价格换算暂不可用', 'Region locked · Current-region price conversion unavailable', '地域制限 · 現在の地域の価格を換算できません'],
    ['价格暂时无法确认', 'Price temporarily unconfirmed', '現在価格を確認できません'],
    ['未取得报价', 'No quote available', '価格情報なし'],
    ['Free', 'Free', '無料'],
    ['（旧汇率 {date}）', ' (stale rate: {date})', '（古い為替レート：{date}）'],
    [' · 旧汇率 {date}', ' · Stale rate: {date}', ' · 古い為替レート：{date}'],
    ['目标地区已确认小计', 'Confirmed subtotal in target region', '対象地域の確認済み小計'],
    ['目标地区预计付款', 'Estimated total in target region', '対象地域の推定合計'],
    ['目标地区预估小计（含锁区换算）', 'Estimated target-region subtotal (includes region-lock conversions)', '対象地域の推定小計（地域制限商品の換算額を含む）'],
    ['目标地区预估总额（含锁区换算）', 'Estimated target-region total (includes region-lock conversions)', '対象地域の推定合計（地域制限商品の換算額を含む）'],
    ['目标地区有 {count} 项锁区，当前地区价格换算暂不可用，未计入预估', 'Region-locked items excluded from estimate because current-region price conversion is unavailable: {count}', '現在の地域の価格を換算できず、推定額に含まれない地域制限商品：{count} 件'],
    ['含 {count} 项目标地区锁区商品，已按当前账号地区价格换算为目标地区币种计入；仅供预算参考，不代表目标地区可购买', 'Includes {count} region-locked items converted from current account-region prices into the target-region currency. For budgeting only; these items remain unavailable in the target region.', '対象地域で制限されている商品 {count} 件を、現在のアカウント地域の価格から対象地域の通貨に換算して含めています。予算の参考額であり、対象地域で購入できることを示すものではありません。'],
    ['锁区商品换算使用旧汇率（{date}）', 'Region-locked item conversions use a stale exchange rate ({date})', '地域制限商品の換算には古い為替レートを使用しています（{date}）'],
    ['目标地区有 {count} 项锁区，未计入小计', 'Region-locked items excluded from subtotal: {count}', '対象地域で制限されているため小計に含まれない商品：{count} 件'],
    ['目标地区有 {count} 项未取得报价，未计入小计', 'Items without a regional quote excluded from subtotal: {count}', '対象地域の価格情報がなく小計に含まれない商品：{count} 件'],
    ['有 {count} 项价格暂时无法确认，未计入小计', 'Items with unconfirmed prices excluded from subtotal: {count}', '価格を確認できず小計に含まれない商品：{count} 件'],
    ['含 {count} 项按当前账号已拥有内容计算的预计补齐价，以 Steam 结算为准', 'Includes {count} completion estimates based on this account’s owned items. Steam checkout is authoritative.', '現在のアカウントの所有状況に基づく推定差額を {count} 件含みます。実際の金額は Steam の決済画面でご確認ください。'],
    ['含 {count} 项礼物捆绑包整包价，未按收礼人计算补齐', 'Includes {count} gift bundles at full price, without recipient completion discounts.', 'ギフト用バンドル全体の価格を {count} 件含みます。受取人の所有状況に応じた割引は計算していません。'],
    ['{days}天 ', '{days}d ', '{days}日 '],
    ['{year}年{month}月{day}日 {time}', '{year}-{month}-{day} {time}', '{year}年{month}月{day}日 {time}'],
    ['折扣结束时间：{date}', 'Sale ends: {date}', 'セール終了日時：{date}'],
    ['折扣结束：{date} · ', 'Sale ends: {date} · ', 'セール終了：{date} · '],
    ['已结束', 'Ended', '終了'],
    ['剩余 {time}', '{time} remaining', '残り {time}'],
    ['暂无评测（0 条）', 'No reviews (0)', 'レビューなし（0 件）'],
    ['{percent}% 好评（{total} 条）', '{percent}% positive ({total} reviews)', '{percent}% が好評（{total} 件）'],
    ['{reviews} · 商店摘要', '{reviews} · Store summary', '{reviews} · ストアの概要'],
    ['发行商', 'Publisher', 'パブリッシャー'],
    ['开发者', 'Developer', '開発元'],
    ['系列', 'Franchise', 'シリーズ'],
    ['正在读取…', 'Loading…', '読み込み中…'],
    ['Steam 未列出', 'Not listed by Steam', 'Steam に記載なし'],
    ['暂不可用', 'Unavailable', '現在利用できません'],
    ['评测', 'Reviews', 'レビュー'],
    ['是', 'Yes', 'はい'],
    ['否', 'No', 'いいえ'],
    ['抢先体验', 'Early Access', '早期アクセス'],
    ['界面', 'Interface', 'インターフェイス'],
    ['完整音频', 'Full audio', 'フル音声'],
    ['字幕', 'Subtitles', '字幕'],
    ['语言支持', 'Language support', '対応言語'],
    ['标签', 'Tags', 'タグ'],
    ['简介', 'Description', '概要'],
    ['正在读取游戏详情…', 'Loading game details…', 'ゲームの詳細を読み込み中…'],
    ['商店详情暂不可用。', 'Store details are temporarily unavailable.', '現在ストアの詳細を取得できません。'],
    ['非受限', 'Unrestricted', '制限なし'],
    ['Steam 正在了解', 'Steam is learning', 'Steam が学習中'],
    ['受限', 'Limited', '機能制限あり'],
    ['无效', 'Invalid', '無効'],
    ['Steam 商店补查缓存', 'Steam store check cache', 'Steam ストア確認のキャッシュ'],
    ['，更新于 {date}', ', updated {date}', '、更新日時：{date}'],
    ['受限游戏数据库', 'Restricted games database', '機能制限ゲームのデータベース'],
    ['无法确认当前登录账号，未显示家庭库缓存。请登录后重试。', 'Could not verify the signed-in account. Family cache is hidden; sign in and try again.', 'ログイン中のアカウントを確認できないため、ファミリーのキャッシュを表示していません。ログインしてからお試しください。'],
    ['家庭库贡献者：{owners}{time}', 'Family library contributors: {owners}{time}', 'ファミリーライブラリの提供者：{owners}{time}'],
    ['\n记录的最早购入时间：{date}', '\nEarliest recorded purchase: {date}', '\n記録上の最も早い購入日時：{date}'],
    ['扫描中……', 'Scanning…', 'スキャン中…'],
    ['现在扫描家庭库', 'Scan family library now', 'ファミリーライブラリをスキャン'],
    ['请前往 Steam 商店扫描，本站使用已保存的缓存。', 'Scan from the Steam store. This site uses the saved cache.', 'スキャンは Steam ストアで行ってください。このサイトでは保存済みキャッシュを使用します。'],
    ['请在已登录的 Steam 商店页面中扫描家庭库。', 'Sign in to the Steam store to scan your family library.', 'Steam ストアにログインしてからファミリーライブラリをスキャンしてください。'],
    ['无法读取登录凭据，请登录 Steam 商店后刷新页面。', 'Could not read credentials. Sign in to the Steam store and reload.', '認証情報を取得できません。Steam ストアにログインして再読み込みしてください。'],
    ['Steam 返回了无效的登录凭据数据。', 'Steam returned invalid login credential data.', 'Steam から無効なログイン情報が返されました。'],
    ['正在读取家庭组……', 'Loading Steam family…', 'Steam ファミリーを読み込み中…'],
    ['当前账号没有可读取的 Steam 家庭组。', 'No accessible Steam family was found for this account.', 'このアカウントで読み込める Steam ファミリーがありません。'],
    ['无法确认当前账号 SteamID，未覆盖已保存的家庭库。', 'Could not verify the account SteamID. The saved family library was preserved.', 'アカウントの SteamID を確認できません。保存済みライブラリは保持されています。'],
    ['正在扫描家庭库游戏……', 'Scanning family library games…', 'ファミリーのゲームをスキャン中…'],
    ['游戏已读取，部分成员昵称暂时无法获取，将显示 SteamID。', 'Games loaded. Some member names are unavailable; SteamIDs will be shown.', 'ゲームを読み込みました。一部メンバーの名前を取得できないため、SteamID を表示します。'],
    ['扫描期间登录账号已变化，未保存结果。', 'The signed-in account changed during the scan. Results were not saved.', 'スキャン中にアカウントが変わったため、結果を保存しませんでした。'],
    ['Steam 家庭', 'Steam family', 'Steam ファミリー'],
    ['扫描完成，已缓存 {count} 个家庭库游戏。', 'Scan complete. Family games cached: {count}.', 'スキャンが完了しました。{count} 件のゲームをキャッシュしました。'],
    ['家庭库扫描失败，原缓存已保留。', 'Family scan failed. The existing cache was preserved.', 'ファミリーのスキャンに失敗しました。既存のキャッシュは保持されています。'],
    ['我的家庭库', 'My family library', 'ファミリーライブラリ'],
    ['查看家庭库贡献统计、最近购入与扫描管理', 'View family contributions, recent purchases and scan controls', 'ファミリーの提供状況・最近の購入・スキャン管理を表示'],
    ['Steam 家庭库', 'Steam family library', 'Steam ファミリーライブラリ'],
    ['请等待扫描完成后再清空缓存。', 'Wait for the scan to finish before clearing the cache.', 'スキャンが完了してからキャッシュを削除してください。'],
    ['确定清空本脚本保存的家庭库记录？', 'Clear the family library records saved by this script?', 'このスクリプトが保存したファミリーライブラリの記録を削除しますか？'],
    ['当前账号的家庭库缓存已清空。', 'The family cache for this account was cleared.', 'このアカウントのファミリーキャッシュを削除しました。'],
    ['清空缓存', 'Clear cache', 'キャッシュを削除'],
    ['最近购入的游戏', 'Recently purchased games', '最近購入したゲーム'],
    ['按接口记录的最早购入时间排序；绿色表示最近 30 天购入且仅一位成员拥有。', 'Sorted by earliest recorded purchase. Green indicates purchases within 30 days owned by only one member.', 'API に記録された最も早い購入日時順です。緑色は 30 日以内の購入で、所有者が 1 人のみのゲームを示します。'],
    ['搜索游戏或贡献者', 'Search games or contributors', 'ゲームや提供者を検索'],
    ['搜索家庭库游戏', 'Search family library games', 'ファミリーのゲームを検索'],
    ['游戏名称', 'Game', 'ゲーム名'],
    ['记录的最早购入时间', 'Earliest recorded purchase', '記録上の最も早い購入日時'],
    ['贡献者', 'Contributors', '提供者'],
    ['{name} · {count} 个游戏 · 上次扫描：{date}', '{name} · {count} games · Last scan: {date}', '{name} · {count} 件のゲーム · 最終スキャン：{date}'],
    ['暂无当前账号的家庭库缓存。', 'No family library cache for this account.', 'このアカウントのファミリーキャッシュはありません。'],
    ['家庭成员贡献统计', 'Family member contributions', 'ファミリーメンバーの提供状況'],
    ['单独贡献', 'Sole owner', '単独所有'],
    ['{count} 人共同拥有', 'Owned by {count} members', '{count} 人が所有'],
    ['{owner}\n{category}：{count} 个游戏\n该成员拥有总数：{total} 个\n占该成员游戏的比例：{percent}%', '{owner}\n{category}: {count} games\nMember’s total: {total} games\nShare of member’s games: {percent}%', '{owner}\n{category}：{count} 件\nこのメンバーの所有総数：{total} 件\nこのメンバーのゲームに占める割合：{percent}%'],
    ['柱条按拥有同一游戏的成员人数分段；悬停查看数量。统计包含当前账号，不代表家庭实际可用的同时游玩份数。', 'Bars are split by the number of members owning each game; hover for counts. Includes this account and does not represent available simultaneous copies.', '棒グラフは同じゲームを所有するメンバー数で区分されています。ホバーで件数を確認できます。現在のアカウントも含み、同時プレイ可能な本数を示すものではありません。'],
    ['未知', 'Unknown', '不明'],
    ['在家庭库中', 'In family library', 'ファミリーで所有'],
    ['您和家庭成员拥有此游戏', 'You and family members own this game', 'あなたとファミリーメンバーがこのゲームを所有しています'],
    ['您的 Steam 家庭库中已有此游戏', 'This game is already in your Steam family library', 'このゲームは Steam ファミリーライブラリにあります'],
    ['查看贡献者（{count}）', 'View contributors ({count})', '提供者を表示（{count}）'],
    ['马上开玩', 'Play now', '今すぐプレイ'],
    ['好友批量留言', 'Bulk profile comments', 'フレンドへの一括コメント'],
    ['勾选下方已加载的好友，向其个人主页发送评论。', 'Select loaded friends below to comment on their profiles.', '読み込み済みのフレンドを選択し、プロフィールにコメントを送信します。'],
    ['已加载好友', 'Loaded friends', '読み込み済みフレンド'],
    ['在线好友', 'Online friends', 'オンラインのフレンド'],
    ['自定义分组', 'Custom groups', 'カスタムグループ'],
    ['自定义好友分组', 'Custom friend groups', 'フレンドのカスタムグループ'],
    ['新分组名称', 'New group name', '新しいグループ名'],
    ['创建分组', 'Create group', 'グループを作成'],
    ['选择分组', 'Select a group', 'グループを選択'],
    ['将已选好友加入分组', 'Add selected friends to group', '選択したフレンドをグループに追加'],
    ['从分组移除已选好友', 'Remove selected friends from group', '選択したフレンドをグループから削除'],
    ['删除分组', 'Delete group', 'グループを削除'],
    ['输入要发送的评论', 'Enter a comment to send', '送信するコメントを入力'],
    ['评论内容', 'Comment text', 'コメント内容'],
    ['已选 {count} 位', 'Selected: {count}', '{count} 人を選択中'],
    ['发送给已选好友', 'Send to selected friends', '選択したフレンドに送信'],
    ['停止后续发送', 'Stop further sends', '以降の送信を停止'],
    ['就绪。勾选好友并填写评论后发送。', 'Ready. Select friends and enter a comment to send.', '準備完了。フレンドを選択し、コメントを入力して送信してください。'],
    ['好友工具', 'Friend tools', 'フレンドツール'],
    ['仅统计当前页面已加载的好友。', 'Only friends loaded on this page are counted.', '現在のページに読み込まれたフレンドのみ集計します。'],
    ['留言', 'Comments', 'コメント'],
    ['留言设置', 'Comment settings', 'コメント設定'],
    ['数据分析', 'Statistics', '統計'],
    ['选择 {name}', 'Select {name}', '{name} を選択'],
    ['勾选要发送评论的好友。', 'Select friends to receive your comment.', 'コメントを送信するフレンドを選択してください。'],
    ['请输入分组名称。', 'Enter a group name.', 'グループ名を入力してください。'],
    ['该分组已存在。', 'That group already exists.', 'そのグループは既に存在します。'],
    ['已创建分组“{name}”。', 'Created group “{name}”.', 'グループ「{name}」を作成しました。'],
    ['请先选择一个分组。', 'Select a group first.', '先にグループを選択してください。'],
    ['请先勾选要加入分组的好友。', 'Select friends to add to the group first.', 'グループに追加するフレンドを選択してください。'],
    ['已将 {count} 位好友加入“{name}”。', 'Added {count} friends to “{name}”.', '「{name}」に {count} 人のフレンドを追加しました。'],
    ['请先勾选要移出分组的好友。', 'Select friends to remove from the group first.', 'グループから削除するフレンドを選択してください。'],
    ['已从“{name}”移除 {count} 位好友。', 'Removed {count} friends from “{name}”.', '「{name}」から {count} 人のフレンドを削除しました。'],
    ['确定删除好友分组“{name}”？', 'Delete friend group “{name}”?', 'フレンドグループ「{name}」を削除しますか？'],
    ['已删除分组“{name}”。', 'Deleted group “{name}”.', 'グループ「{name}」を削除しました。'],
    ['请先在 Steam 好友列表中选择至少一位好友。', 'Select at least one friend in the Steam friends list.', 'Steam のフレンド一覧から 1 人以上選択してください。'],
    ['请输入评论内容。', 'Enter a comment.', 'コメントを入力してください。'],
    ['评论超过 Steam 的 1000 字节限制。', 'The comment exceeds Steam’s 1000-byte limit.', 'コメントが Steam の上限である 1000 バイトを超えています。'],
    ['未能读取 Steam 会话，请刷新好友页面后重试。', 'Could not read the Steam session. Reload the friends page and try again.', 'Steam のセッションを取得できません。フレンドページを再読み込みしてお試しください。'],
    ['将向 {count} 位已选好友的个人主页发送相同评论。此操作无法撤回，继续吗？', 'Send the same comment to {count} selected friends’ profiles? This action cannot be undone.', '選択した {count} 人のフレンドのプロフィールに同じコメントを送信します。この操作は元に戻せません。続行しますか？'],
    ['已确认，准备向 {count} 位好友发送……', 'Confirmed. Preparing to send to {count} friends…', '確認しました。{count} 人のフレンドへの送信を準備中…'],
    ['已发送', 'Sent', '送信済み'],
    ['失败', 'Failed', '失敗'],
    ['待确认', 'Unconfirmed', '未確認'],
    ['未发送', 'Not sent', '未送信'],
    ['正在发送', 'Sending', '送信中'],
    ['处理中', 'Processing', '処理中'],
    ['已停止后续发送', 'Further sends stopped', '以降の送信を停止しました'],
    ['请求失败', 'Request failed', 'リクエストに失敗しました'],
    ['Steam 返回 HTTP {status}，已停止后续发送，请检查权限或等待限流解除', 'Steam returned HTTP {status}. Further sends stopped; check permissions or wait for the rate limit to expire.', 'Steam が HTTP {status} を返したため、以降の送信を停止しました。権限を確認するか、アクセス制限の解除をお待ちください。'],
    ['请求结果待确认，已停止后续发送；请核对个人主页，勿直接重发', 'Result unconfirmed. Further sends stopped; check profiles before retrying.', '結果が未確認のため、以降の送信を停止しました。再送信する前にプロフィールを確認してください。'],
    ['处理完成', 'Processing complete', '処理が完了しました'],
    ['Steam 未确认留言成功', 'Steam did not confirm the comment was posted', 'Steam からコメント投稿の成功を確認できませんでした'],
    ['批量发送中断：{error}', 'Bulk send interrupted: {error}', '一括送信が中断されました：{error}'],
    ['无法读取账号信息，请先登录 Steam 商店并刷新页面。', 'Sign in to the Steam store and refresh this page.', 'Steam ストアにログインしてから、このページを再読み込みしてください。'],
    ['Steam 拒绝了购物车操作。', 'Steam rejected the cart operation.', 'Steam がカート操作を拒否しました。'],
    ['无法读取商品：', 'Cannot read item: ', '商品を読み込めません：'],
    ['选择购买版本', 'Choose an edition', '購入するエディションを選択'],
    ['Steam 未确认全部项目已加入，请先在购物车核对，勿直接重试。', 'Steam did not confirm all items. Check the cart before retrying.', 'すべての商品の追加を確認できませんでした。再試行する前にカートを確認してください。'],
    ['购物车工具', 'Cart tools', 'カートツール'],
    ['购物车导入导出列表', 'Cart import/export list', 'カートのインポート・エクスポート一覧'],
    ['一行一条，# 后为备注，输入自动保存。\n支持商店 / SteamDB 链接、AppID、app/730、sub/123、bundle/456。', 'One item per line; # starts a comment. Automatically saved.\nStore / SteamDB links, AppIDs, app/730, sub/123, bundle/456.', '1 行に 1 商品。# 以降はコメントです。入力は自動保存されます。\nストア / SteamDB のリンク、AppID、app/730、sub/123、bundle/456 に対応。'],
    ['仅导入打折商品', 'Import discounted only', 'セール中の商品のみインポート'],
    ['仅导出打折商品', 'Export discounted only', 'セール中の商品のみエクスポート'],
    ['操作中……', 'Working…', '処理中…'],
    ['导入', 'Import', 'インポート'],
    ['请输入有效的商品链接或 ID。', 'Enter valid item links or IDs.', '有効な商品のリンクまたは ID を入力してください。'],
    ['：格式有误', ': invalid format', '：形式が正しくありません'],
    ['读取成功，选入清单；未提交', 'Read and selected; not submitted', '読み込み・選択済み、未送信'],
    ['正在提交；尚未确认', 'Submitting; not yet confirmed', '送信中、未確認'],
    ['服务端已确认加入', 'Server confirmed in cart', 'サーバーでカートへの追加を確認済み'],
    ['提交失败，请核对购物车', 'Submission failed; check cart', '送信に失敗しました。カートを確認してください'],
    ['提交结果待确认，先核对购物车，勿直接重试', 'Result unconfirmed; check cart before retrying', '結果は未確認です。再試行する前にカートを確認してください'],
    ['读取商品 ', 'Reading item ', '商品を読み込み中 '],
    ['读取成功，无可购买项目', 'Read; no purchase option', '読み込み済み、購入可能な商品なし'],
    ['读取成功，未打折，跳过', 'Read; not discounted, skipped', '読み込み済み、セール対象外のためスキップ'],
    ['；默认采用接口第一个可购买版本', '; first returned purchase option', '；API が最初に返した購入可能なエディションを使用'],
    ['读取失败：', 'Read failed: ', '読み込み失敗：'],
    ['没有符合条件的商品。', 'No matching items.', '条件に一致する商品がありません。'],
    ['实际购买版本和价格已列在文本框中。AppID 默认采用接口返回的第一个可购买版本；如需其他版本，请取消并改填 sub/ 或 bundle/。确认提交 {count} 项？', 'Actual editions and prices are listed in the text box. AppIDs use the first returned purchase option; cancel and use sub/ or bundle/ for another edition. Submit {count} items?', '購入するエディションと価格はテキスト欄に表示されています。AppID は API が最初に返した購入可能なエディションを使用します。別のエディションを指定する場合はキャンセルして sub/ または bundle/ を入力してください。{count} 件を送信しますか？'],
    ['已取消提交，读取结果已保留。', 'Submission cancelled; read results retained.', '送信をキャンセルしました。読み込み結果は保持されています。'],
    ['各项目结果已保存在文本框。请刷新购物车核对；工具不会自动重发写请求。', 'Per-item results saved in the text box. Refresh to verify; writes are never retried automatically.', '各商品の結果をテキスト欄に保存しました。カートを再読み込みして確認してください。書き込みリクエストは自動再送されません。'],
    ['导出', 'Export', 'エクスポート'],
    ['购物车为空或没有符合条件的商品。', 'Cart is empty or no items match.', 'カートが空か、条件に一致する商品がありません。'],
    ['覆盖原有内容', 'Replace existing text', '既存の内容を上書き'],
    ['追加到末尾', 'Append to existing text', '末尾に追加'],
    ['导出方式', 'Export mode', 'エクスポート方法'],
    ['导出完成。', 'Export complete.', 'エクスポートが完了しました。'],
    ['输入接收人的 SteamID 或好友代码；留空暂不指定，取消则停止操作。', 'Recipient SteamID or friend code; leave blank to skip recipient, or cancel to stop.', '受取人の SteamID またはフレンドコードを入力してください。空欄なら受取人を指定せず、キャンセルで操作を停止します。'],
    ['接收人 ID 无效。', 'Invalid recipient ID.', '受取人の ID が無効です。'],
    ['服务端已确认 {confirmed} 项；失败 {failed} 项；待确认 {unconfirmed} 项；未提交 {unsent} 项。', 'Server confirmed: {confirmed}; failed: {failed}; unconfirmed: {unconfirmed}; not submitted: {unsent}.', '確認済み：{confirmed} 件、失敗：{failed} 件、未確認：{unconfirmed} 件、未送信：{unsent} 件。'],
    ['已复核：原有私密购买状态未变化。', 'Verified: original private purchase choices are unchanged.', '確認済み：元の非公開購入設定は変更されていません。'],
    ['警告：Steam 返回的私密状态发生变化，请在原生购物车核对。', 'Warning: Steam returned changed privacy flags. Check the native cart.', '警告：Steam が返した非公開設定が変わっています。Steam のカートで確認してください。'],
    ['暂未确认私密状态，请在原生购物车核对。', 'Privacy status could not be verified. Check the native cart.', '非公開設定を確認できませんでした。Steam のカートで確認してください。'],
    ['操作已停止，不会取消私密标记重试：', 'Stopped; will not clear privacy to retry: ', '操作を停止しました。非公開設定を解除して再試行することはありません：'],
    ['转送礼', 'Set as gift', 'ギフト用に変更'],
    ['转自用', 'Set for myself', '自分用に変更'],
    ['复制', 'Copy', 'コピー'],
    ['已复制。', 'Copied.', 'コピーしました。'],
    ['清除文本', 'Clear text', 'テキストを消去'],
    ['清除文本框和已保存的列表？', 'Clear the text and saved list?', 'テキスト欄と保存済み一覧を消去しますか？'],
    ['重新读取', 'Reload saved text', '保存内容を読み込む'],
    ['重新读取保存的列表？', 'Reload the saved list?', '保存済みの一覧を読み込みますか？'],
    ['购物车历史', 'Cart history', 'カート履歴'],
    ['刷新购物车', 'Refresh cart', 'カートを再読み込み'],
    ['清空购物车', 'Empty cart', 'カートを空にする'],
    ['确定移除购物车中的所有商品？', 'Remove every item from the cart?', 'カートからすべての商品を削除しますか？'],
    ['提取当前已加载商品', 'Extract loaded items', '読み込み済みの商品を抽出'],
    ['用当前商品列表覆盖已保存的文本？', 'Replace the saved text with these items?', '保存済みテキストを現在の商品一覧で上書きしますか？'],
    ['已保存商品列表，可前往购物车批量导入。', 'List saved. Open the cart to import it.', '商品一覧を保存しました。カートで一括インポートできます。'],
    ['✓ 已在购物车中', '✓ In cart', '✓ カート内'],
    ['＋ 加入购物车', '＋ Add to cart', '＋ カートに追加'],
    ['未找到可购买版本，可能尚未发行、免费或受地区限制。', 'No purchase options: unreleased, free, or region restricted.', '購入可能なエディションがありません。未発売・無料・地域制限の可能性があります。'],
    ['✓ 已提交加购', '✓ Submitted', '✓ 追加を送信済み'],
    ['已在购物车中', 'In Cart', 'カート内'],
    ['加入购物车', 'Add to Cart', 'カートに追加'],
    ['请求已取消', 'Request cancelled', 'リクエストをキャンセルしました'],
    ['网络请求失败', 'Network request failed', 'ネットワークリクエストに失敗しました'],
    ['请求超时', 'Request timed out', 'リクエストがタイムアウトしました'],
    ['网络请求无法启动', 'Could not start network request', 'ネットワークリクエストを開始できません'],
    ['接口返回了无效 JSON', 'The API returned invalid JSON', 'API が無効な JSON を返しました'],
    ['排队任务已取消', 'Queued task cancelled', '待機中のタスクをキャンセルしました'],
    ['接口返回了无效数据', 'The API returned invalid data', 'API が無効なデータを返しました'],
    ['无效购买选项', 'Invalid purchase option', '購入オプションが無効です'],
    ['无效商品价格', 'Invalid item price', '商品の価格が無効です'],
    ['无效折扣', 'Invalid discount', '割引が無効です'],
    ['缺少商品列表', 'Missing item list', '商品一覧がありません'],
    ['无效商品', 'Invalid item', '商品が無効です'],
    ['无效购买选项列表', 'Invalid purchase option list', '購入オプション一覧が無効です'],
    ['缺少购物车响应', 'Missing cart response', 'カートの応答がありません'],
    ['缺少购物车项目列表', 'Missing cart item list', 'カートの商品一覧がありません'],
    ['无效购物车项目', 'Invalid cart item', 'カートの商品が無効です'],
    ['无效购物车用途标记', 'Invalid cart usage flags', 'カートの用途設定が無効です'],
    ['Steam 未确认购物车操作成功', 'Steam did not confirm the cart operation', 'Steam からカート操作の成功を確認できませんでした'],
    ['购物车列表无效，无法导出。', 'Invalid cart list; export cancelled.', 'カート一覧が無効なため、エクスポートできません。'],
    ['购物车列表无效，未执行修改。', 'Invalid cart list; no changes made.', 'カート一覧が無効なため、変更していません。'],
    ['Steam 返回了无效的家庭库数据。', 'Steam returned invalid family library data.', 'Steam が無効なファミリーライブラリのデータを返しました。'],
    ['Steam 家庭库接口返回了错误。', 'Steam family library returned an error.', 'Steam ファミリーライブラリのインターフェースがエラーを返しました。'],
    ['家庭库缓存账号或结构无效', 'Invalid family cache account or structure', 'ファミリーキャッシュのアカウントまたは構造が無効です'],
    ['家庭成员列表无效，原缓存已保留。', 'Invalid family member list. Existing cache preserved.', 'ファミリーメンバー一覧が無効です。既存のキャッシュは保持されています。'],
    ['家庭组账号与当前登录账号不一致，原缓存已保留。', 'The family account does not match the signed-in account. Existing cache preserved.', 'ファミリーのアカウントとログイン中のアカウントが一致しません。既存のキャッシュは保持されています。'],
    ['家庭库游戏列表无效，原缓存已保留。', 'Invalid family game list. Existing cache preserved.', 'ファミリーのゲーム一覧が無効です。既存のキャッシュは保持されています。']
  ];

  // ---- i18n/index.js ----
  const LANGUAGE_STORAGE_KEY = 'sse_language';
  const SUPPORTED_LANGUAGES = ['auto', 'zh-CN', 'en', 'ja'];

  function createI18n({ read = (key, fallback) => GM_getValue(key, fallback), browser = typeof navigator === 'undefined' ? {} : navigator } = {}) {
    let preference = 'auto';
    try {
      const saved = read(LANGUAGE_STORAGE_KEY, 'auto');
      if (SUPPORTED_LANGUAGES.includes(saved)) preference = saved;
    } catch (_) { /* A storage failure must not prevent the UI from starting. */ }
    const normalize = value => {
      if (typeof value !== 'string') return null;
      const primary = value.toLowerCase().replace(/_/g, '-').split('-')[0];
      return primary === 'zh' ? 'zh-CN' : primary === 'en' ? 'en' : primary === 'ja' ? 'ja' : null;
    };
    const languages = [...(Array.isArray(browser.languages) ? browser.languages : []), browser.language];
    const language = preference === 'auto' ? languages.map(normalize).find(Boolean) || 'en' : preference;
    const locale = { 'zh-CN': 'zh-CN', en: 'en-US', ja: 'ja-JP' }[language];
    const column = { 'zh-CN': 0, en: 1, ja: 2 }[language];
    const messages = new Map(I18N_MESSAGES.map(row => [row[0], row[column] || row[1] || row[0]]));
    const names = new Map();
    function displayName(type, code, fallback) {
      try {
        if (!names.has(type)) names.set(type, new Intl.DisplayNames([locale], { type }));
        return names.get(type).of(code) || fallback;
      } catch (_) { return fallback || code; }
    }
    return {
      preference, language, locale,
      listSeparator: language === 'en' ? ', ' : '、',
      t(message, values = {}) {
        return (messages.get(message) || message).replace(/\{(\w+)\}/g, (placeholder, key) =>
          Object.prototype.hasOwnProperty.call(values, key) ? String(values[key]) : placeholder);
      },
      countryName(country) { return displayName('region', country.code, language === 'zh-CN' ? country.name : country.nameEn); },
      currencyName(region) {
        const special = { SASIA_USD: '南亚 - 美元', CIS_USD: '独联体 - 美元', LATAM_USD: '拉丁美洲 - 美元', MENA_USD: '中东及北非 - 美元' };
        return special[region.id] ? this.t(special[region.id]) : displayName('currency', region.currency, region.label);
      }
    };
  }

  // Settings are applied together on reload, matching the existing settings workflow.
  const i18n = createI18n();
  const t = (message, values) => i18n.t(message, values);

  // ---- config.js ----
  const STORAGE_KEY_REGION_ID = 'sapx_target_region_id_v1';
  const STORAGE_KEY_SHOW_CODE = 'sapx_show_region_code_v1';

  const REGIONS = [
    { id: 'SASIA_USD', short: 'SASIA', label: 'South Asia - USD', currency: 'USD', ccCandidates: ['PK'] },
    { id: 'CNY', short: 'CN', label: 'Chinese Yuan', currency: 'CNY', ccCandidates: ['CN'] },
    { id: 'INR', short: 'IN', label: 'Indian Rupee', currency: 'INR', ccCandidates: ['IN'] },
    { id: 'UAH', short: 'UA', label: 'Ukrainian Hryvnia', currency: 'UAH', ccCandidates: ['UA'] },
    { id: 'VND', short: 'VN', label: 'Vietnamese Dong', currency: 'VND', ccCandidates: ['VN'] },
    { id: 'IDR', short: 'ID', label: 'Indonesian Rupiah', currency: 'IDR', ccCandidates: ['ID'] },
    { id: 'KZT', short: 'KZ', label: 'Kazakhstani Tenge', currency: 'KZT', ccCandidates: ['KZ'] },
    { id: 'PHP', short: 'PH', label: 'Philippine Peso', currency: 'PHP', ccCandidates: ['PH'] },
    { id: 'KRW', short: 'KR', label: 'South Korea Won', currency: 'KRW', ccCandidates: ['KR'] },
    { id: 'PEN', short: 'PE', label: 'Peruvian Sol', currency: 'PEN', ccCandidates: ['PE'] },
    { id: 'JPY', short: 'JP', label: 'Japanese Yen', currency: 'JPY', ccCandidates: ['JP'] },
    { id: 'CIS_USD', short: 'CIS', label: 'CIS - U.S. Dollar', currency: 'USD', ccCandidates: ['AZ'] },
    { id: 'LATAM_USD', short: 'LATAM', label: 'LATAM - U.S. Dollar', currency: 'USD', ccCandidates: ['AR'] },
    { id: 'MENA_USD', short: 'MENA', label: 'MENA - U.S. Dollar', currency: 'USD', ccCandidates: ['TR'] },
    { id: 'THB', short: 'TH', label: 'Thai Baht', currency: 'THB', ccCandidates: ['TH'] },
    { id: 'MYR', short: 'MY', label: 'Malaysian Ringgit', currency: 'MYR', ccCandidates: ['MY'] },
    { id: 'CLP', short: 'CL', label: 'Chilean Peso', currency: 'CLP', ccCandidates: ['CL'] },
    { id: 'MXN', short: 'MX', label: 'Mexican Peso', currency: 'MXN', ccCandidates: ['MX'] },
    { id: 'UYU', short: 'UY', label: 'Uruguayan Peso', currency: 'UYU', ccCandidates: ['UY'] },
    { id: 'BRL', short: 'BR', label: 'Brazilian Real', currency: 'BRL', ccCandidates: ['BR'] },
    { id: 'TWD', short: 'TW', label: 'Taiwan Dollar', currency: 'TWD', ccCandidates: ['TW'] },
    { id: 'ZAR', short: 'ZA', label: 'South African Rand', currency: 'ZAR', ccCandidates: ['ZA'] },
    { id: 'AED', short: 'AE', label: 'U.A.E. Dirham', currency: 'AED', ccCandidates: ['AE'] },
    { id: 'HKD', short: 'HK', label: 'Hong Kong Dollar', currency: 'HKD', ccCandidates: ['HK'] },
    { id: 'NZD', short: 'NZ', label: 'New Zealand Dollar', currency: 'NZD', ccCandidates: ['NZ'] },
    { id: 'NOK', short: 'NO', label: 'Norwegian Krone', currency: 'NOK', ccCandidates: ['NO'] },
    { id: 'KWD', short: 'KW', label: 'Kuwaiti Dinar', currency: 'KWD', ccCandidates: ['KW'] },
    { id: 'COP', short: 'CO', label: 'Colombian Peso', currency: 'COP', ccCandidates: ['CO'] },
    { id: 'AUD', short: 'AU', label: 'Australian Dollar', currency: 'AUD', ccCandidates: ['AU'] },
    { id: 'USD', short: 'US', label: 'U.S. Dollar', currency: 'USD', ccCandidates: ['US'] },
    { id: 'CAD', short: 'CA', label: 'Canadian Dollar', currency: 'CAD', ccCandidates: ['CA'] },
    { id: 'SGD', short: 'SG', label: 'Singapore Dollar', currency: 'SGD', ccCandidates: ['SG'] },
    { id: 'SAR', short: 'SA', label: 'Saudi Riyal', currency: 'SAR', ccCandidates: ['SA'] },
    { id: 'QAR', short: 'QA', label: 'Qatari Riyal', currency: 'QAR', ccCandidates: ['QA'] },
    { id: 'GBP', short: 'GB', label: 'British Pound', currency: 'GBP', ccCandidates: ['GB'] },
    { id: 'EUR', short: 'EU', label: 'Euro', currency: 'EUR', ccCandidates: ['EU', 'DE'] },
    { id: 'PLN', short: 'PL', label: 'Polish Zloty', currency: 'PLN', ccCandidates: ['PL'] },
    { id: 'CRC', short: 'CR', label: 'Costa Rican Colon', currency: 'CRC', ccCandidates: ['CR'] },
    { id: 'ILS', short: 'IL', label: 'Israeli New Shekel', currency: 'ILS', ccCandidates: ['IL'] },
    { id: 'CHF', short: 'CH', label: 'Swiss Franc', currency: 'CHF', ccCandidates: ['CH'] },
    { id: 'RUB', short: 'RU', label: 'Russian Ruble', currency: 'RUB', ccCandidates: ['RU'] }
  ];

  function getRegionById(id) { return REGIONS.find(r => r.id === id) || null; }
  function getTargetRegion() { const id = GM_getValue(STORAGE_KEY_REGION_ID, 'CNY'); return getRegionById(id) || getRegionById('CNY'); }
  function getShowRegionCode() { return Boolean(GM_getValue(STORAGE_KEY_SHOW_CODE, true)); }
  function isCartPage() { return /^\/cart(?:\/|$)/i.test(location.pathname); }
  function isWishlistPage() { return /^\/wishlist(?:\/|$)/i.test(location.pathname); }

  const STYLE_ID = 'sapx-style';
  const EXTRA_CLASS = 'sapx-extra-price';
  const CART_SUMMARY_ID = 'sapx-cart-summary';
  const MARK_ATTR = 'data-sapx-region';

  const UI_STYLE_ID = 'sapx-ui-style';
  const UI_ROOT_ID = 'sapx-ui-root';

  // ---- logging/policy.js ----
  // Logging owns its settings. The legacy field is read only once for migration.
  const LOG_LEVELS = Object.freeze({ debug: 10, info: 20, warn: 30, error: 40, off: Infinity });
  const LOG_LEVEL_KEY = 'sse_log_level';

  function isLogLevel(value) {
    return typeof value === 'string' && Object.hasOwn(LOG_LEVELS, value);
  }

  function createLogPolicy(read, write) {
    let current = 'info';
    try {
      const saved = read(LOG_LEVEL_KEY);
      if (isLogLevel(saved)) current = saved;
      else if (saved == null) {
        const legacy = read('Storage:Setting');
        const value = typeof legacy === 'string' ? JSON.parse(legacy) : legacy;
        if (isLogLevel(value?.logLevel)) {
          current = value.logLevel;
          write(LOG_LEVEL_KEY, current);
        }
      }
    } catch (_) { /* Diagnostics must also work when storage is unavailable. */ }
    return {
      getLevel() {
        try {
          const saved = read(LOG_LEVEL_KEY);
          if (isLogLevel(saved)) current = saved;
        } catch (_) {}
        return current;
      },
      setLevel(value) {
        if (!isLogLevel(value)) throw new TypeError('无效的日志等级：' + value);
        write(LOG_LEVEL_KEY, value);
        current = value;
      }
    };
  }

  // ---- logging/format.js ----
  // Store snapshots, never live objects, DOM nodes, credentials or request bodies.
  function snapshotLogData(input) {
    const seen = new WeakSet();
    let remaining = 150;
    const privateKey = /token|authorization|cookie|sessionid|password|secret|comment|gift_message/i;
    const cleanText = value => String(value)
      .replace(/((?:access_token|sessionid|token|key)=)[^\s&#]+/gi, '$1[redacted]')
      .replace(/Bearer\s+\S+/gi, 'Bearer [redacted]').slice(0, 3000);
    function visit(value, depth) {
      if (--remaining < 0) return '[limit]';
      if (value == null || typeof value === 'boolean' || typeof value === 'number') return value;
      if (typeof value === 'string') return cleanText(value);
      if (typeof value !== 'object') return cleanText(value);
      if (seen.has(value)) return '[circular]';
      if (depth > 5) return '[depth limit]';
      seen.add(value);
      try {
        if (value.nodeType) return { node: value.nodeName || 'DOM', id: value.id || undefined };
        if (Object.prototype.toString.call(value) === '[object Error]') {
          return { name: cleanText(value.name), message: cleanText(value.message), stack: cleanText(value.stack || ''),
            ...(value.cause === undefined ? {} : { cause: visit(value.cause, depth + 1) }) };
        }
        if (Array.isArray(value)) return value.slice(0, 40).map(item => visit(item, depth + 1));
        if (Object.prototype.toString.call(value) === '[object Map]') return visit([...value.entries()], depth + 1);
        const result = {};
        for (const key of Object.keys(value).slice(0, 40)) {
          if (privateKey.test(key)) result[key] = '[redacted]';
          else {
            const descriptor = Object.getOwnPropertyDescriptor(value, key);
            Object.defineProperty(result, key, { enumerable: true, configurable: true, writable: true,
              value: descriptor && 'value' in descriptor ? visit(descriptor.value, depth + 1) : '[accessor]' });
          }
        }
        return result;
      } catch (_) { return '[unavailable]'; }
    }
    return visit(input, 0);
  }

  function renderLogRecord(sink, record) {
    const palette = { debug: '#536c84', info: '#14618b', warn: '#855400', error: '#b32c30' };
    // DEBUG uses log deliberately: users need not enable DevTools' Verbose filter.
    const method = record.level === 'debug' ? 'log' : record.level;
    const output = typeof sink[method] === 'function' ? sink[method] : sink.log;
    if (typeof output !== 'function') return;
    const timing = record.durationMs === undefined ? '' : ` · ${record.durationMs}ms`;
    const trace = record.operation ? ` @${record.operation}` : '';
    output.call(sink,
      '%c SSE %c %s %c %s %c %s %c%s',
      'background:#1b2838;color:#9ed8f5;border-radius:3px;padding:2px 5px;font-weight:bold',
      'color:#77838f;font-family:monospace', record.time.slice(11, 23) + 'Z',
      `background:${palette[record.level]};color:#fff;border-radius:3px;padding:2px 5px;font-weight:bold`, record.level.toUpperCase(),
      'font-weight:bold', `${record.module} / ${record.step}`,
      'font-weight:normal', `#${record.sequence}${trace}${timing} ${record.message}`,
      record);
  }

  // ---- logging/service.js ----
  function createDiagnostics({ read, write, sink, now = () => Date.now(), capacity = 200 }) {
    const policy = createLogPolicy(read, write);
    const history = [];
    let sequence = 0;
    let operation = 0;
    const enabled = level => isLogLevel(level) && level !== 'off' && LOG_LEVELS[level] >= LOG_LEVELS[policy.getLevel()];

    function emit(module, level, step, message, data, extra = {}) {
      if (!enabled(level)) return;
      try {
        const record = {
          sequence: ++sequence, time: new Date(now()).toISOString(), level, module, step,
          message: snapshotLogData(String(message)), ...extra,
          data: snapshotLogData(typeof data === 'function' ? data() : data)
        };
        history.push(record);
        if (history.length > capacity) history.shift();
        renderLogRecord(sink, record);
      } catch (_) { /* Logging must never interrupt the feature being observed. */ }
    }

    function scope(module) {
      const logger = { enabled };
      for (const level of ['debug', 'info', 'warn', 'error']) {
        logger[level] = (step, message, data) => emit(module, level, step, message, data);
      }
      logger.begin = (step, data, level = 'debug') => {
        const id = ++operation;
        const started = now();
        let settled = false;
        emit(module, level, step, '开始', data, { operation: id, status: 'start' });
        const finish = (severity, status, message, details) => {
          if (settled) return;
          settled = true;
          emit(module, severity, step, message, details, { operation: id, status,
            durationMs: Math.max(0, now() - started) });
        };
        const span = {
          end: (message = '完成', details) => finish(level, 'success', message, details),
          fail: (error, details) => finish('error', 'failure', '失败', { error, details }),
          cancel: (message = '已取消', details) => finish(level, 'cancelled', message, details)
        };
        for (const severity of ['debug', 'info', 'warn', 'error']) {
          span[severity] = (childStep, message, details) => {
            if (!settled) emit(module, severity, `${step}.${childStep}`, message, details, { operation: id });
          };
        }
        return span;
      };
      return Object.freeze(logger);
    }
    return Object.freeze({ scope, enabled, getLevel: policy.getLevel, setLevel: policy.setLevel,
      records: () => JSON.parse(JSON.stringify(history)), clear: () => { history.length = 0; } });
  }

  // ---- logging/index.js ----
  const diagnostics = createDiagnostics({
    read: key => GM_getValue(key, null),
    write: (key, value) => GM_setValue(key, value),
    sink: console
  });

  // ---- shared.js ----
  function createElement(tag, content, className) {
    const element = document.createElement(tag);
    if (content !== undefined) element.textContent = content;
    if (className) element.className = className;
    return element;
  }

  async function forEachConcurrent(items, concurrency, callback) {
    const iterator = items?.[Symbol.iterator]?.() || Array.from(items || []).values();
    const workerCount = Math.max(1, Math.floor(concurrency) || 1);
    let nextIndex = 0;
    await Promise.all(Array.from({ length: workerCount }, async () => {
      for (;;) {
        const entry = iterator.next();
        if (entry.done) return;
        await callback(entry.value, nextIndex++);
      }
    }));
  }

  function readStoreSession(doc, globals = {}) {
    const config = doc.querySelector('#application_config');
    const parse = (raw, name) => {
      try {
        const value = JSON.parse(raw || '{}');
        return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
      } catch (_) {
        diagnostics.scope('session').debug('config.invalid', '页面配置不可解析，尝试其他来源', { attribute: name });
        return {};
      }
    };
    const read = name => parse(config?.getAttribute(name), name);
    const ssr = parse(doc.querySelector('#valve-ssr-data')?.textContent, 'valve-ssr-data');
    const settings = { ...ssr.Config, ...globals.Config, ...read('data-config') };
    const userConfig = { ...ssr.UserConfig, ...globals.UserConfig };
    const user = read('data-store_user_config');
    const info = read('data-userinfo');
    let steamid = String(info.steamid || userConfig.steamid || globals.g_steamID || '');
    let token = user.webapi_token;
    const loaderData = globals.SSR?.loaderData ?? ssr.loaderData;
    for (const entry of Array.isArray(loaderData) ? loaderData : []) {
      try {
        const data = typeof entry === 'string' ? JSON.parse(entry) : entry;
        token ||= data?.strWebAPIToken;
        steamid ||= String(data?.steamid || '');
      } catch (_) {}
    }
    const account = globals.g_AccountID || userConfig.accountid;
    if (!steamid && account) {
      const accountId = Number(account);
      if (Number.isInteger(accountId) && accountId > 0 && accountId <= 4294967295) steamid = String(76561197960265728n + BigInt(accountId));
    }
    const country = settings.COUNTRY || settings.COUNTRY_CODE || settings.country_code || userConfig.country_code || userConfig.country || globals.g_strCountryCode || '';
    return { steamid, token, country: String(country).toUpperCase(), language: settings.LANGUAGE || globals.g_strLanguage || 'schinese' };
  }

  function encodeBase64(bytes) {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
    let result = '';
    for (let index = 0; index < bytes.length; index += 3) {
      const first = bytes[index], second = bytes[index + 1] || 0, third = bytes[index + 2] || 0;
      result += chars[first >> 2] + chars[((first & 3) << 4) | (second >> 4)] +
        (index + 1 < bytes.length ? chars[((second & 15) << 2) | (third >> 6)] : '=') +
        (index + 2 < bytes.length ? chars[third & 63] : '=');
    }
    return result;
  }

  function appendRawVarint(target, value) {
    let current = BigInt.asUintN(64, BigInt(value));
    while (current > 127n) { target.push(Number(current & 127n) | 128); current >>= 7n; }
    target.push(Number(current));
  }
  function appendVarint(target, field, value) { target.push(field * 8); appendRawVarint(target, value); }
  function appendBool(target, field, value) { if (value) appendVarint(target, field, 1); }
  function appendFixed64(target, field, value) {
    target.push(field * 8 + 1);
    let current = BigInt(value);
    for (let index = 0; index < 8; index++) { target.push(Number(current & 255n)); current >>= 8n; }
  }
  function appendProtoBytes(target, field, bytes) {
    target.push(field * 8 + 2);
    appendRawVarint(target, bytes.length);
    for (const byte of bytes) target.push(byte);
  }
  function appendString(target, field, value) { appendProtoBytes(target, field, new TextEncoder().encode(String(value))); }
  function protoString(value) { return new TextDecoder().decode(value); }

  function protoReader(data, message) {
    const bytes = data instanceof Uint8Array ? data : new Uint8Array(data);
    let offset = 0;
    const invalid = () => invalidResponse(message);
    return {
      get done() { return offset === bytes.length; },
      varint() {
        let value = 0n;
        for (let shift = 0n; shift <= 63n && offset < bytes.length; shift += 7n) {
          const byte = bytes[offset++];
          if (shift === 63n && byte > 1) break;
          value |= BigInt(byte & 127) << shift;
          if (!(byte & 128)) return value;
        }
        throw invalid();
      },
      bytes(length) {
        if (!Number.isSafeInteger(length) || length < 0 || length > bytes.length - offset) throw invalid();
        const value = bytes.subarray(offset, offset + length);
        offset += length;
        return value;
      }
    };
  }

  function decodeProtobuf(data, message) {
    const reader = protoReader(data, message);
    const fields = [];
    while (!reader.done) {
      const tag = reader.varint();
      const field = Number(tag >> 3n), wire = Number(tag & 7n);
      if (!field || field > 0x1fffffff) throw invalidResponse(message);
      let value;
      if (wire === 0) value = reader.varint();
      else if (wire === 1) {
        value = 0n;
        for (const [index, byte] of reader.bytes(8).entries()) value |= BigInt(byte) << BigInt(index * 8);
      } else if (wire === 2) value = reader.bytes(Number(reader.varint()));
      else if (wire === 5) value = reader.bytes(4);
      else throw invalidResponse(message);
      fields.push({ field, wire, value });
    }
    return fields;
  }

  // ---- runtime.js ----
  const featureScopes = new Map();
  const SCRIPT_OWNED_SELECTOR = '#sapx-ui-root, #sapx-cart-summary, #sse-cart-tools, .sse-cart-dialog, #sse-family-dialog, #sse-family-chart-tooltip, #sse-family-nav, #sse-cart-extract, #sse-friend-tools, #sse-game-hover, .sapx-extra-price, .sapx-region-status, .sapx-region-locked, .sse-family-badge, .sse-family-banner, .sse-quick-add, .sse-restriction-badge, .sse-wishlist-sale-expiration';

  const modalFocusStack = [];
  function activateModalFocus(panel, { onClose, initialFocus } = {}) {
    const opener = document.activeElement;
    const previousTabindex = panel.getAttribute?.('tabindex');
    panel.setAttribute('tabindex', '-1');
    const visible = element => element?.isConnected && !element.disabled && !element.closest('[hidden], [inert]') &&
      element.getClientRects().length > 0 && window.getComputedStyle(element).visibility !== 'hidden';
    const items = () => [...panel.querySelectorAll('button, input, select, textarea, a[href], summary, [tabindex], [contenteditable="true"]')]
      .filter(element => element.tabIndex >= 0 && visible(element));
    const focus = () => (visible(initialFocus) ? initialFocus : items()[0] || panel).focus?.({ preventScroll: true });
    const entry = { panel, focus };
    const top = () => modalFocusStack.at(-1) === entry;
    const keydown = event => {
      if (!top()) return;
      if (event.key === 'Escape') {
        event.preventDefault(); event.stopImmediatePropagation(); onClose?.();
      } else if (event.key === 'Tab') {
        const controls = items();
        const current = controls.indexOf(document.activeElement);
        if (!controls.length || current < 0 || (event.shiftKey ? current === 0 : current === controls.length - 1)) {
          event.preventDefault();
          (controls.length ? controls[event.shiftKey ? controls.length - 1 : 0] : panel).focus({ preventScroll: true });
        }
      }
    };
    const focusin = event => { if (top() && !panel.contains(event.target)) focus(); };
    modalFocusStack.push(entry);
    document.addEventListener('keydown', keydown, true);
    document.addEventListener('focusin', focusin, true);
    focus();
    let disposed = false;
    return () => {
      if (disposed) return;
      disposed = true;
      const wasTop = top();
      modalFocusStack.splice(modalFocusStack.indexOf(entry), 1);
      document.removeEventListener('keydown', keydown, true);
      document.removeEventListener('focusin', focusin, true);
      if (previousTabindex == null) panel.removeAttribute('tabindex'); else panel.setAttribute('tabindex', previousTabindex);
      if (!wasTop) return;
      const parent = modalFocusStack.at(-1);
      if (visible(opener) && (!parent || parent.panel.contains(opener))) opener.focus({ preventScroll: true });
      else if (parent) parent.focus();
      else {
        const previous = document.body.getAttribute('tabindex');
        document.body.setAttribute('tabindex', '-1'); document.body.focus({ preventScroll: true });
        if (previous == null) document.body.removeAttribute('tabindex'); else document.body.setAttribute('tabindex', previous);
      }
    };
  }

  function isStorePageReady() {
    const page = typeof unsafeWindow === 'undefined' ? window : unsafeWindow;
    return location.hostname !== 'store.steampowered.com' || !page.SSR || Boolean(page.SSR.hydrated);
  }

  function createFeatureScope(name) {
    featureScopes.get(name)?.dispose();
    const disposers = new Set();
    const controller = typeof AbortController === 'function' ? new AbortController() : {
      signal: { aborted: false, addEventListener() {}, removeEventListener() {} },
      abort() { this.signal.aborted = true; }
    };
    const scope = {
      signal: controller.signal,
      get active() { return !controller.signal.aborted; },
      own(dispose) { disposers.add(dispose); return dispose; },
      release(dispose) { disposers.delete(dispose); },
      listen(target, event, callback, options) {
        target.addEventListener(event, callback, options);
        scope.own(() => target.removeEventListener(event, callback, options));
      },
      timeout(callback, delay) {
        let id;
        const cancel = () => { clearTimeout(id); disposers.delete(cancel); };
        id = setTimeout(() => { disposers.delete(cancel); if (scope.active) callback(); }, delay);
        scope.own(cancel);
        return cancel;
      },
      interval(callback, delay) {
        const id = setInterval(() => { if (scope.active) callback(); }, delay);
        return scope.own(() => clearInterval(id));
      },
      wait(delay, signal = controller.signal) {
        return new Promise(resolve => {
          const finish = value => { controller.signal.removeEventListener('abort', abort); signal.removeEventListener('abort', abort); resolve(value); };
          const abort = () => { cancel(); finish(false); };
          const cancel = scope.timeout(() => finish(true), delay);
          if (!scope.active || signal.aborted) abort();
          else {
            controller.signal.addEventListener('abort', abort, { once: true });
            signal.addEventListener('abort', abort, { once: true });
          }
        });
      },
      dispose() {
        if (!scope.active) return;
        controller.abort();
        for (const dispose of disposers) {
          try { dispose(); } catch (error) { diagnostics.scope('core').warn('dispose.failed', '功能清理失败', { name, error }); }
        }
        disposers.clear();
        if (featureScopes.get(name) === scope) featureScopes.delete(name);
      }
    };
    featureScopes.set(name, scope);
    return scope;
  }

  function queryIncluding(root, selector) {
    const result = root.matches?.(selector) ? [root] : [];
    return result.concat(Array.from(root.querySelectorAll?.(selector) || []));
  }

  const mutationHubs = new WeakMap();
  const isScriptOwned = node => Boolean(node?.closest?.(SCRIPT_OWNED_SELECTOR) || node?.matches?.(SCRIPT_OWNED_SELECTOR));

  function dispatchDomMutations(records, subscriptions, direct = false) {
    if (!subscriptions.length) return;
    const shallow = new Map();
    const subtrees = new Map();
    const removals = new Set();
    const textTargets = new Set();
    const batches = new Map(subscriptions.map(sub => [sub, { targets: new Set(), removals: [] }]));
    const ownership = new Map();
    const owned = node => {
      if (!ownership.has(node)) ownership.set(node, isScriptOwned(node));
      return ownership.get(node);
    };
    const external = node => node.nodeType === 3 || (node.nodeType === 1 && !owned(node));
    function collect(map, node, interested) {
      if (!node || owned(node) || !interested.length) return;
      if (!map.has(node)) map.set(node, new Set());
      for (const sub of interested) map.get(node).add(sub);
    }
    for (const record of records) {
      const target = record.target.nodeType === 3 ? record.target.parentElement : record.target;
      if (!target || owned(target)) continue;
      if (record.type === 'childList') {
        const added = Array.from(record.addedNodes || []);
        const removed = Array.from(record.removedNodes || []);
        const additions = added.filter(external);
        const detached = removed.filter(external);
        if ((added.length || removed.length) && !additions.length && !detached.length) continue;
        collect(shallow, target, subscriptions);
        for (const node of additions) {
          collect(node.nodeType === 3 ? shallow : subtrees, node.nodeType === 3 ? target : node, subscriptions);
        }
        for (const node of detached) removals.add(node);
      } else if (record.type === 'attributes') {
        collect(subtrees, target, direct ? subscriptions : subscriptions.filter(sub => sub.attributes.includes(record.attributeName)));
      } else if (record.type === 'characterData') {
        textTargets.add(target);
      }
    }

    const textSubscriptions = subscriptions.filter(sub => sub.characterData);
    for (const target of textTargets) {
      collect(shallow, target, textSubscriptions.filter(sub => sub.characterData === true || target.closest?.(sub.characterData)));
    }
    for (const [node, interested] of subtrees) collect(shallow, node, [...interested]);
    for (const [node, interested] of shallow) for (const sub of interested) {
      const { targets } = batches.get(sub);
      if (node.matches?.(sub.selector)) targets.add(node);
      const ancestor = node.parentElement?.closest?.(sub.selector);
      if (ancestor && !owned(ancestor)) targets.add(ancestor);
    }
    // Search each changed subtree once with the union of interested selectors.
    for (const [node, interested] of subtrees) {
      const selector = [...new Set([...interested].map(sub => sub.selector))].join(',');
      for (const match of node.querySelectorAll?.(selector) || []) {
        if (owned(match)) continue;
        for (const sub of interested) {
          if (interested.size === 1 || match.matches(sub.selector)) {
            batches.get(sub).targets.add(match);
          }
        }
      }
    }
    const detached = [...removals].some(node => node.nodeType === 1 && node.isConnected === false);
    for (const [sub, batch] of batches) {
      if (sub.removalSelector) for (const node of removals) {
        if (node.matches?.(sub.removalSelector) || node.querySelector?.(sub.removalSelector)) batch.removals.push(node);
      }
      const pruneVisibility = sub.trackVisibility && detached;
      if (batch.targets.size || batch.removals.length || pruneVisibility) sub.receive(batch, pruneVisibility);
    }
  }

  function subscribeDomMutations(root, subscription) {
    let hub = mutationHubs.get(root);
    if (!hub) {
      const subscriptions = new Set();
      const dispatch = records => dispatchDomMutations(records, [...subscriptions].filter(sub => sub.scope.active));
      const observer = new MutationObserver(dispatch);
      hub = { subscriptions, observer, dispatch, optionsKey: null };
      mutationHubs.set(root, hub);
    }
    function updateOptions() {
      const subscriptions = [...hub.subscriptions];
      const attributes = [...new Set(subscriptions.flatMap(sub => sub.attributes))].sort();
      const characterData = subscriptions.some(sub => sub.characterData);
      const key = JSON.stringify([characterData, attributes]);
      if (key === hub.optionsKey) return;
      hub.optionsKey = key;
      hub.observer.observe(root, { childList: true, subtree: true, characterData,
        ...(attributes.length ? { attributes: true, attributeFilter: attributes } : {}) });
    }
    const drain = () => {
      const records = hub.observer.takeRecords?.();
      if (records?.length) hub.dispatch(records);
    };
    if (hub.subscriptions.size) drain();
    hub.subscriptions.add(subscription);
    updateOptions();
    return () => {
      hub.subscriptions.delete(subscription);
      if (hub.subscriptions.size) { drain(); updateOptions(); }
      else { hub.observer.disconnect(); mutationHubs.delete(root); }
    };
  }

  function createDomScanner({ scope, selector, process, changed, removed, delay = 200,
    attributes = [], characterData = false, removalSelector = selector, root = document.body,
    name = 'dom', initial = true, intersection }) {
    const log = diagnostics.scope(name);
    const pending = new Set();
    const metrics = { fullScans: 0, batches: 0, candidates: 0, durationMs: 0 };
    let cancelTimer;
    let dirty = false;
    const removedNodes = new Set();
    const visibility = new Map();
    const visibilitySignal = node => visibility.get(node)?.signal;
    const viewport = intersection && typeof IntersectionObserver === 'function'
      ? new IntersectionObserver(onIntersection, intersection) : null;
    function unobserve(node) {
      visibility.get(node)?.abort();
      visibility.delete(node);
      viewport.unobserve(node);
    }
    async function processTargets(targets) {
      try { await process(targets, viewport ? visibilitySignal : undefined); }
      catch (error) { if (scope.active) log.error('scan.failed', '动态节点处理失败', { error }); }
    }
    function onIntersection(entries) {
      if (!scope.active) return;
      const states = new Map(entries.map(entry => [entry.target, entry.isIntersecting]));
      const entered = [];
      for (const [node, isIntersecting] of states) {
        if (!visibility.has(node)) continue;
        if (node.isConnected === false) { unobserve(node); continue; }
        const controller = visibility.get(node);
        if (isIntersecting && !controller) {
          visibility.set(node, new AbortController());
          entered.push(node);
        } else if (!isIntersecting && controller) {
          controller.abort();
          visibility.set(node, null);
        }
      }
      if (entered.length) processTargets(entered);
    }
    async function flush() {
      const cancel = cancelTimer;
      cancelTimer = null;
      cancel?.();
      if (!scope.active) return;
      const targets = [...pending].filter(node => node.isConnected !== false);
      pending.clear();
      const hadChanges = dirty;
      const detachedNodes = [...removedNodes];
      removedNodes.clear();
      dirty = false;
      const start = Date.now();
      try {
        if (detachedNodes.length) removed?.(detachedNodes);
        if (hadChanges) changed?.();
        const ready = viewport ? targets.filter(node => {
          if (visibility.has(node)) return Boolean(visibility.get(node));
          visibility.set(node, null);
          viewport.observe(node);
          return false;
        }) : targets;
        if (ready.length) await processTargets(ready);
      } catch (error) { if (scope.active) log.error('scan.failed', '动态节点处理失败', { error }); }
      metrics.batches++;
      metrics.candidates += targets.length;
      metrics.durationMs += Date.now() - start;
      log.debug('scan.batch', '局部扫描完成', { ...metrics, targets: targets.length });
    }
    function schedule() { if (!cancelTimer) cancelTimer = scope.timeout(flush, delay); }
    const subscription = { scope, selector, attributes, characterData,
      removalSelector: removed || changed ? removalSelector : null, trackVisibility: Boolean(viewport),
      receive({ targets, removals }, detached) {
        if (detached) {
          for (const node of visibility.keys()) if (node.isConnected === false) unobserve(node);
        }
        if (!targets.size && !removals.length) return;
        for (const node of targets) pending.add(node);
        for (const node of removals) removedNodes.add(node);
        dirty = true;
        schedule();
      } };
    const unsubscribe = subscribeDomMutations(root, subscription);
    const notify = records => { if (scope.active) dispatchDomMutations(records, [subscription], true); };
    scope.own(() => { unsubscribe(); cancelTimer?.(); pending.clear(); removedNodes.clear(); });
    if (viewport) scope.own(() => {
      viewport.disconnect();
      for (const controller of visibility.values()) controller?.abort();
      visibility.clear();
    });
    const scan = () => {
      metrics.fullScans++;
      if (root === document.body && document.querySelectorAll) {
        for (const match of document.querySelectorAll(selector)) if (!isScriptOwned(match)) pending.add(match);
      } else for (const match of queryIncluding(root, selector)) if (!isScriptOwned(match)) pending.add(match);
      dirty = true;
      schedule();
    };
    if (initial) scan();
    return { scan, notify, flush, metrics };
  }

  // ---- pages.js ----
  const CART_ITEM_ROW = '.bKkQiLkI-vk-';
  const CART_ITEM_WRAPPER = '.i-xXuvHLioU-[role="button"]';
  const CART_ITEM_CAPSULE = 'a.wuZBJ1ixmBQ-[href], ._7RJqaqzA6VI- a[href]';
  const CART_ITEM_PRICES = '.StoreOriginalPrice, .j3jr1YqpBGk- > .-nS4ZC0Bruo-';
  const PAGE_ADAPTERS = Object.freeze({
    wishlist: { rows: '.wishlist_row, .wishlistRowItem, [data-rfd-draggable-id^="WishlistItem-"], .Panel div[data-index]' },
    storeSale: { rows: 'a.search_result_row, a.tab_item, a.tab_row_item, a.recommendation_link, .store_main_capsule, .store_capsule, .small_cap, .large_cap, [data-ds-appid], [data-app-id]' },
    cart: { rows: CART_ITEM_ROW + ', ' + CART_ITEM_WRAPPER, total: '.i1XZFikuzME- .n9HLAjXXhvI-', anchors: '.i1XZFikuzME-, a[href*="checkout.steampowered.com/checkout"]' },
    quick: { rows: 'a.search_result_row, a.tab_item, a.recommendation_link, .wishlist_row, [data-rfd-draggable-id^="WishlistItem-"], .game_purchase_action' },
    family: { rows: 'a[href*="/app/"], [data-ds-appid], [data-app-id], [data-rfd-draggable-id^="WishlistItem-"]',
      anchors: '#wishlist_link, #store_nav_wishlist_link, a[href*="/wishlist"], .queue_and_playtime, #game_area_purchase, .game_area_purchase' },
    restrictions: { titles: '#appHubAppName, .search_result_row .title, .tab_item_name, .wishlist_row .title, ' +
      '[data-rfd-draggable-id^="WishlistItem-"] a[href*="/app/"], .gameListRow .gameListRowItemName, ' +
      '.recommendation_link .game_name, .capsule .title, .store_capsule .title, .tab_item_title, ' +
      '.store_main_capsule .app_name, .store_main_capsule .app_name > div, .dailydeal_desc .game_name, ' +
      '.home_content .game_name, .community_recommendation_app .app_name, .home_content.single .single_title, ' +
      '[data-ds-appid] [class*="StoreSaleWidgetTitle"], [data-ds-appid] [class*="GameName"]' }
  });
  const ITEM_ATTRIBUTES = ['href', 'data-ds-appid', 'data-ds-packageid', 'data-ds-bundleid', 'data-app-id', 'data-rfd-draggable-id'];
  const PRICE_SELECTORS = [
    '.discount_final_price', '.discount_original_price', '.game_purchase_price',
    '.game_area_dlc_price', '.col.search_price.responsive_secondrow strike',
    '.col.search_price.responsive_secondrow .discount_final_price',
    '.Panel.Focusable .StoreOriginalPrice', '.Panel.Focusable .pk-LoKoNmmPK4GBiC9DR8',
    '._2WLaY5TxjBGVyuWe_6KS3N', '.game_area_purchase_game_dropdown_selection > span',
    '.game_area_purchase_game_dropdown_menu_item_text',
    '.StoreOriginalPrice', '.j3jr1YqpBGk- > .-nS4ZC0Bruo-'
  ].join(',');
  const CONVERSION_SELECTORS = [
    '.discount_prices > .discount_final_price',
    '.Hxi-pnf9Xlw- span.HOrB6lehQpg-', '.btnv6_white_transparent > span',
    '.Wh0L8EnwsPV_8VAu8TOYr', '._3j4dI1yA7cRfCvK8h406OB', '._1EKGZBnKFWOr3RqVdnLMRN', '._3fFFsvII7Y2KXNLDk_krOW',
    'div.accountData.price', '.addfunds_area_purchase_game.game_area_purchase_game > h1',
    '.addfunds_area_purchase_game.game_area_purchase_game.es_custom_money > p',
    'div.vTro5UlZ-gU- > div.QO6CjVPSFuI-', 'a.En-WtuWIGUc- > span.nikULGV-7Q0-',
    'div.-OkCLv-56oQ- > div._9Rf9BwU0xAQ-', 'div.-OkCLv-56oQ- > div.-HQzBzl6lqI-',
    'label.qhUI2RnjHYw-', 'button.cDJOlrqyRq8-.n5jTCXrzS8A-.Focusable', 'div.f6hU22EA7Z8peFWZVBJU',
    '.Panel.Focusable ._3-o3G9jt3lqcvbRXt8epsn.StoreOriginalPrice', '.Panel.Focusable .pk-LoKoNmmPK4GBiC9DR8',
    '._2WLaY5TxjBGVyuWe_6KS3N', '#checkout_review_cart_area .checkout_review_item_price > .price',
    '#review_subtotal_value.price', '#review_total_value.price', '#account_dropdown .account_name',
    '#es_summary .es_market_summary_item', '#marketWalletBalanceAmount', 'span.normal_price[data-price]',
    'button.inqz7Zdx9Xg-.ob-nIzzquk8-.fkz-MePtKwI-.D8IENuW8Q7w-', 'span.IokSIloSPlA-',
    'text.recharts-text.recharts-cartesian-axis-tick-value > tspan',
    '.QFW0BtI4l77AFmv1xLAkx._1B1XTNsfuwOaDPAkkr8M42 ._3hEeummFKRey8l5VXxZwxz > span',
    '.game_area_purchase_game_dropdown_selection > span',
    '.game_area_purchase_game_dropdown_menu_items_container_background.game_area_purchase_game_dropdown_menu_items_container td.game_area_purchase_game_dropdown_menu_item_text',
    '.discount_original_price', '.discount_final_price', '.col.search_price.responsive_secondrow strike',
    '#header_wallet_balance > span.tooltip', '.esi-wishlist-stat > .num',
    '.salepreviewwidgets_StoreOriginalPrice_1EKGZ', '.salepreviewwidgets_StoreSalePriceBox_Wh0L8',
    '.contenthubshared_OriginalPrice_3hBh3', '.contenthubshared_FinalPrice_F_tGv',
    '.salepreviewwidgets_StoreSalePriceBox_Wh0L8:not(.salepreviewwidgets_StoreSalePrepurchaseLabel_Wxeyn)',
    'tr.wallet_table_row > td.wht_total', 'tr.wallet_table_row > td.wht_wallet_change.wallet_column',
    'tr.wallet_table_row > td.wht_wallet_balance.wallet_column', '.package_totals_row > .price:not(.bundle_discount)',
    '#package_savings_bar > .savings.bundle_savings', '.home_page_content_title a.btn_small_tall > span'
  ];
  function getConversionSelectors() {
    return isCartPage() ? CONVERSION_SELECTORS.concat([
      '.StoreOriginalPrice', '.j3jr1YqpBGk- > .-nS4ZC0Bruo-', '.i1XZFikuzME- .n9HLAjXXhvI-',
      'main [class*="price" i]', 'main [class*="Price"]', '[role="main"] [class*="price" i]',
      '[class*="cart" i] [class*="price" i]', '[data-testid*="price" i]'
    ]) : CONVERSION_SELECTORS;
  }

  // ---- items.js ----
  function itemRef(type, id) {
    const canonical = { app: 'app', sub: 'package', package: 'package', bundle: 'bundle' }[type];
    const number = Number(id);
    return canonical && /^\d+$/.test(String(id)) && Number.isSafeInteger(number) && number > 0
      ? { type: canonical, id: String(number) } : null;
  }
  function itemField(item) { return { app: 'appid', package: 'packageid', sub: 'packageid', bundle: 'bundleid' }[itemRef(item.type, item.id)?.type]; }
  function itemKey(item) { const ref = itemRef(item.type, item.id); return ref ? `${ref.type}:${ref.id}` : null; }
  function itemFromLink(href) {
    const match = String(href || '').match(/\/(app|sub|bundle)\/(\d+)(?:\/|$|\?)/);
    return match ? itemRef(match[1], match[2]) : null;
  }
  function inferItemFromScope(scopeEl) {
    if (!scopeEl) return null;
    const wishlist = scopeEl.closest('[data-rfd-draggable-id^="WishlistItem-"]');
    const wishId = wishlist?.getAttribute('data-rfd-draggable-id')?.match(/^WishlistItem-(\d+)/)?.[1];
    if (wishId) return itemRef('app', wishId);
    const purchase = scopeEl.closest('.game_area_purchase_game, .game_area_purchase_game_wrapper');
    if (purchase) {
      for (const node of purchase.querySelectorAll('[href*="/bundle/"], [onclick*="ShowBundleInfo"], [onclick*="addBundleToCart"], [data-ds-bundleid]')) {
        const id = node.getAttribute('data-ds-bundleid') ||
          (node.getAttribute('href') || node.getAttribute('onclick') || '').match(/(?:\/bundle\/|ShowBundleInfo\(['"]?|addBundleToCart\(['"]?)(\d+)/)?.[1];
        const ref = itemRef('bundle', id);
        if (ref) return ref;
      }
      const bundleHolder = scopeEl.closest('[data-ds-bundleid]');
      const bundleId = bundleHolder?.getAttribute('data-ds-bundleid')?.split(',')[0];
      if (itemRef('bundle', bundleId)) return itemRef('bundle', bundleId);
      const sub = purchase.querySelector('input[name="subid"]');
      const ref = itemRef('package', sub?.value);
      if (ref) return ref;
      const add = purchase.querySelector('a[href*="addToCart"], button[onclick*="addToCart"], a[onclick*="addToCart"]');
      const id = (add?.getAttribute('href') || add?.getAttribute('onclick') || '').match(/(?:addToCart\(|subid=)(\d+)/)?.[1];
      if (itemRef('package', id)) return itemRef('package', id);
      for (const [type, attr] of [['bundle', 'data-ds-bundleid'], ['package', 'data-ds-packageid'], ['app', 'data-ds-appid']]) {
        const holder = purchase.querySelector(`[${attr}]`);
        const value = holder?.getAttribute(attr)?.split(',')[0];
        if (itemRef(type, value)) return itemRef(type, value);
      }
    }
    const holder = scopeEl.closest('[data-ds-appid],[data-ds-packageid],[data-ds-bundleid],[data-app-id]');
    if (holder) {
      for (const [type, attr] of [['bundle', 'data-ds-bundleid'], ['package', 'data-ds-packageid'], ['app', 'data-ds-appid'], ['app', 'data-app-id']]) {
        const value = holder.getAttribute(attr);
        if (!value) continue;
        // Multi-app capsules must not silently inherit the first unrelated game.
        return itemRef(type, value);
      }
    }
    const link = scopeEl.closest('a[href]');
    const own = itemFromLink(link?.getAttribute('href'));
    if (own) return own;
    const card = scopeEl.closest('.search_result_row, .tab_item, .recommendation_link, .wishlist_row, .game_area_purchase_game, .game_purchase_action, .i-xXuvHLioU-, .bKkQiLkI-vk-') || scopeEl;
    const links = card.querySelectorAll('a[href*="/app/"],a[href*="/sub/"],a[href*="/bundle/"]');
    const refs = new Map();
    for (const child of links) {
      const ref = itemFromLink(child.getAttribute('href'));
      if (ref) refs.set(itemKey(ref), ref);
    }
    if (refs.size === 1) return refs.values().next().value;
    if (!refs.size && purchase) return itemFromLink(location.pathname);
    const current = itemFromLink(location.pathname);
    if (current && (purchase || (current.type === 'app' && scopeEl.closest('#game_area_purchase')))) return current;
    return null;
  }

  function invalidResponse(message = t('接口返回了无效数据')) { return Object.assign(new Error(message), { kind: 'invalid-response' }); }
  function validatePurchaseOption(option) {
    if (!option || typeof option !== 'object' ||
        (!itemRef('package', option.packageid) && !itemRef('bundle', option.bundleid))) throw invalidResponse(t('无效购买选项'));
    for (const key of ['final_price_in_cents', 'original_price_in_cents']) {
      if (option[key] != null && (!/^\d+$/.test(String(option[key])) || !Number.isSafeInteger(Number(option[key])))) throw invalidResponse(t('无效商品价格'));
    }
    if (option.discount_pct != null && (!Number.isFinite(Number(option.discount_pct)) || Number(option.discount_pct) < 0 || Number(option.discount_pct) > 100)) throw invalidResponse(t('无效折扣'));
    return option;
  }
  function validateStoreItems(data) {
    const items = data?.response?.store_items;
    if (!Array.isArray(items)) throw invalidResponse(t('缺少商品列表'));
    for (const item of items) {
      if (!item || typeof item !== 'object') throw invalidResponse(t('无效商品'));
      if (item.purchase_options != null && !Array.isArray(item.purchase_options)) throw invalidResponse(t('无效购买选项列表'));
      item.purchase_options?.forEach(validatePurchaseOption);
      if (item.best_purchase_option) validatePurchaseOption(item.best_purchase_option);
    }
    return items;
  }
  function validateCartResponse(data, method) {
    const response = data?.response;
    if (!response || typeof response !== 'object' || Array.isArray(response)) throw invalidResponse(t('缺少购物车响应'));
    if (method === 'GetCart') {
      if (!response.cart || !Array.isArray(response.cart.line_items)) throw invalidResponse(t('缺少购物车项目列表'));
      for (const item of response.cart.line_items) {
        if (!item || !/^\d+$/.test(String(item.line_item_id)) ||
            (!itemRef('package', item.packageid) && !itemRef('bundle', item.bundleid))) throw invalidResponse(t('无效购物车项目'));
        if (item.flags != null && (typeof item.flags !== 'object' || Array.isArray(item.flags))) throw invalidResponse(t('无效购物车用途标记'));
        for (const key of ['is_gift', 'is_private']) {
          if (item.flags?.[key] != null && typeof item.flags[key] !== 'boolean') throw invalidResponse(t('无效购物车用途标记'));
        }
      }
    }
    return response;
  }

  // In-flight entries are never evicted. Settled entries have a TTL and a cap.
  function createAsyncCache({ load, ttl = 300000, missingTtl = 60000, retryDelay = 30000, maxEntries = 500,
    now = () => Date.now() }) {
    const entries = new Map();
    function prune() {
      for (const [key, entry] of entries) if (!entry.pending && entry.expires <= now()) entries.delete(key);
      for (const [key, entry] of entries) {
        if (entries.size <= maxEntries) break;
        if (!entry.pending) entries.delete(key);
      }
    }
    return {
      get(key, ...args) {
        const saved = entries.get(key);
        if (saved && (saved.pending || saved.expires > now())) return saved.promise;
        const entry = { pending: true, expires: Infinity };
        entry.promise = Promise.resolve().then(() => load(key, ...args)).then(value => {
          entry.expires = now() + (value == null ? missingTtl : ttl);
          return value;
        }, error => { entry.expires = now() + retryDelay; throw error; }).finally(() => { entry.pending = false; prune(); });
        entries.set(key, entry);
        prune();
        return entry.promise;
      },
      clear() { entries.clear(); },
      get size() { return entries.size; }
    };
  }

  // ---- network.js ----
  function requestError(kind, message, status) { return Object.assign(new Error(message), { kind, ...(status == null ? {} : { status }) }); }
  async function gmRequest(url, { signal, retries = 0, ...options } = {}) {
    const address = new URL(url);
    const task = diagnostics.scope('network').begin('request', { method: options.method || 'GET', endpoint: address.origin + address.pathname });
    const retryLimit = (options.method || 'GET').toUpperCase() === 'GET' && Number.isInteger(retries) ? Math.max(0, Math.min(retries, 2)) : 0;
    try {
      for (let attempt = 0; ; attempt++) {
        try {
          const response = await gmRequestAttempt(url, { ...options, signal });
          task.end('请求完成', { status: response.status });
          return response;
        } catch (error) {
          const transient = error.kind === 'network' || error.kind === 'timeout' ||
            (error.kind === 'http' && [408, 429, 500, 502, 503, 504].includes(error.status));
          if (!transient || attempt >= retryLimit || signal?.aborted) throw error;
          task.warn('retry', '读取暂时失败，稍后重试', { attempt: attempt + 1, kind: error.kind, status: error.status });
          await new Promise((resolve, reject) => {
            const abort = () => { clearTimeout(timer); signal?.removeEventListener('abort', abort); reject(requestError('aborted', t('请求已取消'))); };
            const timer = setTimeout(() => { signal?.removeEventListener('abort', abort); resolve(); }, 1000 * 2 ** attempt);
            signal?.addEventListener('abort', abort, { once: true });
            if (signal?.aborted) abort();
          });
        }
      }
    } catch (error) {
      if (error.kind === 'aborted') task.cancel();
      else task.fail(error, { kind: error.kind, status: error.status });
      throw error;
    }
  }
  function gmRequestAttempt(url, { signal, timeout = 20000, probe = false, ...options } = {}) {
    return new Promise((resolve, reject) => {
      let handle;
      let settled = false;
      const finish = (error, value) => {
        if (settled) return;
        settled = true;
        signal?.removeEventListener('abort', abort);
        if (error) reject(error);
        else resolve(value);
      };
      const abort = () => { finish(requestError('aborted', t('请求已取消'))); handle?.abort(); };
      if (signal?.aborted) { abort(); return; }
      signal?.addEventListener('abort', abort, { once: true });
      try {
        handle = GM_xmlhttpRequest({
          ...options, method: options.method || 'GET', url, timeout,
          ...(probe ? { headers: { ...options.headers, Range: 'bytes=0-16383' } } : {}),
          onprogress: event => {
            if (probe && event.loaded >= 16384) {
              finish(null, { status: event.status || 206, responseText: '' });
              handle?.abort();
            }
          },
          onload: response => {
            if ((response.status >= 200 && response.status < 300) || (response.status === 0 && response.responseText)) finish(null, response);
            else finish(requestError('http', 'HTTP ' + response.status, response.status));
          },
          onerror: () => finish(requestError('network', t('网络请求失败'))),
          ontimeout: () => finish(requestError('timeout', t('请求超时'))),
          onabort: () => finish(requestError('aborted', t('请求已取消')))
        });
      } catch (_) { finish(requestError('network', t('网络请求无法启动'))); }
    });
  }
  async function gmGet(url, options) { return (await gmRequest(url, options)).responseText; }

  // No automatic retries: writes may have succeeded even when their response was lost.
  async function fetchJson(url, { signal, timeout = 20000, ...options } = {}) {
    const address = new URL(url, location.href);
    const task = diagnostics.scope('network').begin('fetch', { method: options.method || 'GET', endpoint: address.origin + address.pathname });
    const controller = new AbortController();
    let timedOut = false;
    const abort = () => controller.abort();
    if (signal?.aborted) abort();
    signal?.addEventListener('abort', abort, { once: true });
    const timer = setTimeout(() => { timedOut = true; abort(); }, timeout);
    try {
      const response = await fetch(url, { ...options, signal: controller.signal });
      if (!response.ok) throw requestError('http', 'HTTP ' + response.status, response.status);
      let data;
      try { data = await response.json(); } catch (_) { throw requestError('invalid-response', t('接口返回了无效 JSON')); }
      task.end('请求完成', { status: response.status });
      return { data, headers: response.headers };
    } catch (cause) {
      const error = controller.signal.aborted ? requestError(timedOut ? 'timeout' : 'aborted', timedOut ? t('请求超时') : t('请求已取消'))
        : cause.kind ? cause : requestError('network', t('网络请求失败'));
      task.fail(error);
      throw error;
    } finally { clearTimeout(timer); signal?.removeEventListener('abort', abort); }
  }

  async function fetchBinary(url, { signal, timeout = 20000, ...options } = {}) {
    const address = new URL(url, location.href);
    const task = diagnostics.scope('network').begin('fetch-binary', { method: options.method || 'GET', endpoint: address.origin + address.pathname });
    const controller = new AbortController();
    let timedOut = false;
    const abort = () => controller.abort();
    if (signal?.aborted) abort();
    signal?.addEventListener('abort', abort, { once: true });
    const timer = setTimeout(() => { timedOut = true; abort(); }, timeout);
    try {
      const response = await fetch(url, { ...options, signal: controller.signal });
      if (!response.ok) throw requestError('http', 'HTTP ' + response.status, response.status);
      const data = await response.arrayBuffer();
      task.end('请求完成', { status: response.status });
      return { data, headers: response.headers, status: response.status };
    } catch (cause) {
      const error = controller.signal.aborted ? requestError(timedOut ? 'timeout' : 'aborted', timedOut ? t('请求超时') : t('请求已取消'))
        : cause.kind ? cause : requestError('network', t('网络请求失败'));
      task.fail(error);
      throw error;
    } finally { clearTimeout(timer); signal?.removeEventListener('abort', abort); }
  }

  class RequestQueue {
    constructor(concurrency = 4) { this.concurrency = concurrency; this.running = 0; this.queue = []; }
    enqueue(task, { signal } = {}) {
      return new Promise((resolve, reject) => {
        if (signal?.aborted) { reject(requestError('aborted', t('排队任务已取消'))); return; }
        const job = { task, resolve, reject, signal };
        job.abort = () => {
          const index = this.queue.indexOf(job);
          if (index >= 0) this.queue.splice(index, 1);
          reject(requestError('aborted', t('排队任务已取消')));
        };
        signal?.addEventListener('abort', job.abort, { once: true });
        this.queue.push(job);
        diagnostics.scope('network').debug('queue.add', '请求进入队列', { waiting: this.queue.length, running: this.running });
        this._deq();
      });
    }
    _deq() {
      if (this.running >= this.concurrency) return;
      const job = this.queue.shift();
      if (!job) return;
      job.signal?.removeEventListener('abort', job.abort);
      this.running++;
      Promise.resolve().then(() => {
        if (job.signal?.aborted) throw requestError('aborted', t('排队任务已取消'));
        return job.task();
      }).then(job.resolve).catch(job.reject).finally(() => { this.running--; this._deq(); });
    }
  }
  const requestQueue = new RequestQueue(4);

  // ---- cache.js ----
  const SCRIPT_CACHE_KEYS = Object.freeze([
    'sse_restrictions_database_v1', 'sse_restrictions_steam_v1',
    'sse_restrictions_steam_requests_v1', 'sse_family_cache_v1', 'sse_family_cache_v2', 'Storage:RateCache', 'Storage:RateRequests'
  ]);

  function clearScriptCaches() {
    try {
      SCRIPT_CACHE_KEYS.forEach(key => GM_deleteValue(key));
      diagnostics.scope('cache').info('clear', '脚本缓存已清除，刷新页面以释放内存缓存');
      location.reload();
    } catch (error) {
      diagnostics.scope('cache').error('clear.failed', '清除脚本缓存失败', { error });
      window.alert(t('清除缓存失败，请查看脚本日志。'));
    }
  }

  // ---- styles.js ----
  function addStyle() {
    if (!document.getElementById(STYLE_ID)) {
      const style = document.createElement('style');
      style.id = STYLE_ID;
      style.textContent =
        '.sapx-extra-price{margin-left:6px;font-size:0.9em;opacity:1;white-space:nowrap;pointer-events:none;color:#67c1f5;display:inline-block;font-weight:normal;text-decoration:none!important}' +
        '.sapx-extra-price::before,.sapx-extra-price::after{content:none!important;display:none!important}' +
        '.sapx-region-status{display:inline-block;margin-left:6px;color:#acb2b8;font-size:0.9em;font-weight:normal;white-space:nowrap;pointer-events:none}' +
        '.sapx-region-locked{display:inline-block;margin-left:6px;color:#e46767!important;font-size:0.9em;font-weight:700;white-space:nowrap;pointer-events:none}' +
        'strike .sapx-extra-price,.discount_original_price .sapx-extra-price,.StoreOriginalPrice .sapx-extra-price{opacity:0.65;font-size:0.85em;color:#acb2b8;text-decoration:none!important}' +
        '#sapx-cart-summary{margin-top:8px;margin-bottom:8px;padding:8px 0;border-top:1px solid rgba(255,255,255,0.1);color:#c6d4df;font-size:12px;line-height:1.4}' +
        '#sapx-cart-summary .sapx-row{display:flex;justify-content:space-between;gap:8px;align-items:center}' +
        '#sapx-cart-summary .sapx-label{font-size:11px;opacity:0.8;color:#acb2b8}' +
        '#sapx-cart-summary .sapx-value{font-weight:700;white-space:nowrap;color:#67c1f5;font-size:14px}' +
        '#sapx-cart-summary .sapx-warn{margin-top:4px;color:#e46767;font-size:10px;opacity:0.9}' +
        '.game_purchase_action_bg .discount_prices .discount_original_price{text-decoration:none!important}' +
        '.game_purchase_action_bg .discount_prices .discount_original_price::before,.game_purchase_action_bg .discount_prices .discount_original_price::after{content:none!important;display:none!important}' +
        '.game_purchase_action_bg .discount_prices .discount_original_price .sapx-extra-price{text-decoration:none!important}' +
        '#sse-game-hover{position:fixed;z-index:1200;box-sizing:border-box;margin:0;color:#20354a;background:#dce6ed;border-radius:6px;box-shadow:0 5px 22px #0009;font:13px/1.45 Arial,sans-serif;white-space:normal;overflow-wrap:anywhere}' +
        '#sse-game-hover[hidden]{display:none}' +
        '#sse-game-hover .sse-game-hover-body{box-sizing:border-box;overflow:auto;overscroll-behavior:contain;padding:12px 14px;border-radius:inherit}' +
        '#sse-game-hover .sse-game-hover-body>div+div{margin-top:5px}' +
        '#sse-game-hover .sse-game-hover-title{margin-bottom:8px;color:#132839;font-size:15px;font-weight:700}' +
        '#sse-game-hover .sse-game-hover-tags{display:flex;flex-wrap:wrap;gap:4px;margin:4px 0 8px}' +
        '#sse-game-hover .sse-game-hover-tags span{padding:1px 5px;border-radius:3px;background:#b9cfdf;color:#20354a;font-size:12px}' +
        '#sse-game-hover[data-side="left"]::after{content:"";position:absolute;left:calc(100% - 6px);top:var(--sse-game-hover-arrow);width:12px;height:12px;background:inherit;transform:translateY(-50%) rotate(45deg);pointer-events:none}';
      document.head.appendChild(style);
    }
    if (!document.getElementById(UI_STYLE_ID)) {
      const style = document.createElement('style');
      style.id = UI_STYLE_ID;
      style.textContent =
        '#' + UI_ROOT_ID + '{position:fixed;inset:0;z-index:2147483647;display:none}' +
        '#' + UI_ROOT_ID + '.sapx-open{display:block}' +
        '#' + UI_ROOT_ID + ' .sapx-backdrop{position:absolute;inset:0;background:rgba(0,0,0,0.72)}' +
        '#' + UI_ROOT_ID + ' .sapx-panel{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(520px,calc(100vw - 24px));background:linear-gradient(180deg,#1b2838 0%,#171a21 100%);border:1px solid rgba(255,255,255,0.08);box-shadow:0 18px 60px rgba(0,0,0,0.65);border-radius:6px;color:#c6d4df;font-family:Arial,Helvetica,sans-serif}' +
        '#' + UI_ROOT_ID + ' .sapx-header{display:flex;align-items:center;justify-content:space-between;padding:14px 14px 10px 14px;border-bottom:1px solid rgba(255,255,255,0.08)}' +
        '#' + UI_ROOT_ID + ' .sapx-title{font-size:14px;font-weight:700;letter-spacing:0.2px;color:#e5e5e5}' +
        '#' + UI_ROOT_ID + ' .sapx-close{appearance:none;border:0;background:transparent;color:#8f98a0;font-size:18px;line-height:1;cursor:pointer;padding:4px 6px}' +
        '#' + UI_ROOT_ID + ' .sapx-close:hover{color:#c6d4df}' +
        '#' + UI_ROOT_ID + ' .sapx-body{padding:14px;max-height:65vh;overflow-y:auto}' +
        '#' + UI_ROOT_ID + ' .sapx-input{box-sizing:border-box;width:100%;background:#0f141b;border:1px solid rgba(255,255,255,0.12);border-radius:4px;color:#c6d4df;padding:8px 10px;font-size:13px}' +
        '#' + UI_ROOT_ID + ' .sapx-details .sapx-field{margin-top:12px}' +
        '#' + UI_ROOT_ID + ' .sapx-error{color:#e46767;margin-top:8px;font-size:12px}' +
        '#' + UI_ROOT_ID + ' .sapx-field{display:flex;flex-direction:column;gap:6px;margin-bottom:12px}' +
        '#' + UI_ROOT_ID + ' .sapx-label{font-size:12px;color:#acb2b8}' +
        '#' + UI_ROOT_ID + ' select.sapx-select{appearance:none;background:#0f141b;border:1px solid rgba(255,255,255,0.12);border-radius:4px;color:#c6d4df;padding:8px 10px;font-size:13px;outline:none}' +
        '#' + UI_ROOT_ID + ' select.sapx-select:focus{border-color:rgba(103,193,245,0.8);box-shadow:0 0 0 2px rgba(103,193,245,0.15)}' +
        '#' + UI_ROOT_ID + ' .sapx-details{border:1px solid rgba(255,255,255,0.08);border-radius:4px;background:rgba(0,0,0,0.15);padding:10px}' +
        '#' + UI_ROOT_ID + ' .sapx-details summary{cursor:pointer;color:#67c1f5;font-size:12px;list-style:none}' +
        '#' + UI_ROOT_ID + ' .sapx-details summary::-webkit-details-marker{display:none}' +
        '#' + UI_ROOT_ID + ' .sapx-row{display:flex;align-items:center;gap:10px;margin-top:10px}' +
        '#' + UI_ROOT_ID + ' .sapx-check{display:flex;align-items:center;gap:8px;font-size:13px;color:#c6d4df}' +
        '#' + UI_ROOT_ID + ' input[type="checkbox"].sapx-checkbox{width:16px;height:16px;accent-color:#67c1f5}' +
        '#' + UI_ROOT_ID + ' .sapx-footer{display:flex;justify-content:flex-end;gap:10px;padding:12px 14px;border-top:1px solid rgba(255,255,255,0.08)}' +
        '#' + UI_ROOT_ID + ' .sapx-btn{appearance:none;border:0;border-radius:2px;padding:8px 12px;font-weight:700;cursor:pointer;font-size:13px}' +
        '#' + UI_ROOT_ID + ' .sapx-btn-primary{background:linear-gradient(180deg,#67c1f5 0%,#4aa3d6 100%);color:#0b1117}' +
        '#' + UI_ROOT_ID + ' .sapx-btn-primary:hover{filter:brightness(1.03)}' +
        '#' + UI_ROOT_ID + ' .sapx-btn-ghost{background:rgba(255,255,255,0.06);color:#c6d4df}' +
        '#' + UI_ROOT_ID + ' .sapx-btn-ghost:hover{background:rgba(255,255,255,0.09)}';
      document.head.appendChild(style);
    }
  }

  // ---- settings.js ----
  let settingsModalFocus;
  function closeSettingsUI(root) {
    root.classList.remove('sapx-open');
    settingsModalFocus?.(); settingsModalFocus = null;
  }
  function ensureSettingsUI() {
    let root = document.getElementById(UI_ROOT_ID);
    if (root) return root;
    root = document.createElement('div');
    root.id = UI_ROOT_ID;
    root.lang = i18n.language;
    root.innerHTML = `
      <div class="sapx-backdrop"></div>
      <div class="sapx-panel" role="dialog" aria-modal="true" aria-label="${t('Steam Store Enhancer 设置')}">
        <div class="sapx-header"><div class="sapx-title">${t('Steam Store Enhancer 设置')}</div><button class="sapx-close" type="button" aria-label="${t('关闭')}">×</button></div>
        <div class="sapx-body">
          <div class="sapx-error" id="sse-recovery" role="status"></div>
          <div class="sapx-field"><label class="sapx-label" for="sse-language">${t('界面语言')}</label><select class="sapx-select" id="sse-language"><option value="auto">${t('自动（跟随浏览器）')}</option><option value="zh-CN">简体中文</option><option value="en">English</option><option value="ja">日本語</option></select></div>
          <div class="sapx-field"><label class="sapx-label" for="sapx-region-select">${t('额外显示的地区')}</label><select class="sapx-select" id="sapx-region-select"></select></div>
          <div class="sapx-field"><label class="sapx-label" for="sse-extra-currency">${t('额外地区价格显示货币')}</label><select class="sapx-select" id="sse-extra-currency"></select></div>
          <div class="sapx-field"><label class="sapx-check"><input class="sapx-checkbox" id="sse-extra-enabled" type="checkbox" />${t('启用额外地区价格')}</label></div>
          <div class="sapx-field"><label class="sapx-check"><input class="sapx-checkbox" id="sse-convert-enabled" type="checkbox" />${t('启用价格转换')}</label></div>
          <div class="sapx-field"><label class="sapx-check"><input class="sapx-checkbox" id="sse-cart-enabled" type="checkbox" />${t('启用快速加购与购物车管理')}</label></div>
          <div class="sapx-field"><label class="sapx-check"><input class="sapx-checkbox" id="sse-family-enabled" type="checkbox" />${t('启用家庭库游戏标记')}</label></div>
          <div class="sapx-field"><label class="sapx-check"><input class="sapx-checkbox" id="sse-restrictions-enabled" type="checkbox" />${t('显示游戏受限状态')}</label></div>
          <div class="sapx-field"><label class="sapx-check"><input class="sapx-checkbox" id="sse-wishlist-sale-enabled" type="checkbox" />${t('显示愿望单及商店列表折扣倒计时')}</label></div>
          <div class="sapx-field"><label class="sapx-check"><input class="sapx-checkbox" id="sse-game-hover-enabled" type="checkbox" />${t('悬停时显示游戏详情')}</label></div>
          <div class="sapx-field"><label class="sapx-check"><input class="sapx-checkbox" id="sse-family-auto" type="checkbox" />${t('每隔 24 小时自动扫描家庭库')}</label></div>
          <div class="sapx-field"><button class="sapx-btn sapx-btn-ghost" type="button" id="sse-family-open">${t('管理家庭库：扫描、贡献统计与最近购入')}</button></div>
          <div class="sapx-field"><label class="sapx-label" for="sse-convert-region">${t('价格转换目标地区')}</label><select class="sapx-select" id="sse-convert-region"></select></div>
          <div class="sapx-field"><label class="sapx-label" for="sse-log">${t('日志等级')}</label><select class="sapx-select" id="sse-log"><option value="debug">${t('debug · 全部步骤')}</option><option value="info">${t('info · 运行概况')}</option><option value="warn">${t('warn · 警告和错误')}</option><option value="error">${t('error · 仅错误')}</option><option value="off">${t('off · 关闭')}</option></select></div>
          <div class="sapx-field"><button class="sapx-btn sapx-btn-ghost" type="button" id="sse-copy-logs">${t('复制诊断日志')}</button></div>
          <details class="sapx-details" id="sapx-adv"><summary>${t('更多设置')}</summary>
            <div class="sapx-row"><label class="sapx-check"><input class="sapx-checkbox" id="sse-cart-country" type="checkbox" />${t('显示账号地区')}</label></div>
            <div class="sapx-field"><label class="sapx-label" for="sse-symbol">${t('转换后的货币符号')}</label><input class="sapx-input" id="sse-symbol" type="text" maxlength="20" /></div>
            <div class="sapx-field"><label class="sapx-label" for="sse-position">${t('货币符号位置')}</label><select class="sapx-select" id="sse-position"><option value="before">${t('价格之前')}</option><option value="after">${t('价格之后')}</option></select></div>
            <div class="sapx-field"><label class="sapx-label" for="sse-cache-hours">${t('汇率缓存有效期（小时）')}</label><input class="sapx-input" id="sse-cache-hours" type="number" min="0.01" step="any" /></div>
            <div class="sapx-field"><label class="sapx-label" for="sse-restriction-days">${t('Steam 受限补查缓存有效期（天，1—365）')}</label><input class="sapx-input" id="sse-restriction-days" type="number" min="1" max="365" step="1" /></div>
            <div class="sapx-row"><label class="sapx-check"><input class="sapx-checkbox" id="sse-custom-enabled" type="checkbox" />${t('使用自定义汇率')}</label></div>
            <div class="sapx-field"><label class="sapx-label" for="sse-rate">${t('自定义汇率（1 单位目标货币可兑换的原货币数量）')}</label><input class="sapx-input" id="sse-rate" type="number" min="0.000001" step="any" /></div>
            <div class="sapx-row"><label class="sapx-check"><input class="sapx-checkbox" id="sse-disable-market" type="checkbox" />${t('在市场首页禁用价格转换')}</label></div>
            <div class="sapx-error" id="sse-error" role="alert"></div>
            <div class="sapx-row"><label class="sapx-check"><input class="sapx-checkbox" id="sapx-show-code" type="checkbox" /><span>${t('显示地区代码（例如 CN / US）')}</span></label></div>
          </details>
        </div>
        <div class="sapx-footer"><button class="sapx-btn sapx-btn-ghost" type="button" id="sapx-cancel">${t('取消')}</button><button class="sapx-btn sapx-btn-primary" type="button" id="sapx-save">${t('保存并刷新')}</button></div>
      </div>`;
    document.documentElement.appendChild(root);
    const close = () => closeSettingsUI(root);
    root.querySelector('.sapx-backdrop').addEventListener('click', close);
    root.querySelector('.sapx-close').addEventListener('click', close);
    root.querySelector('#sapx-cancel').addEventListener('click', close);
    root.querySelector('#sse-family-open').addEventListener('click', () => { close(); familyLibrary.open(); });
    root.querySelector('#sse-copy-logs').addEventListener('click', async () => {
      const log = diagnostics.scope('settings');
      try {
        await GM_setClipboard(JSON.stringify({ level: diagnostics.getLevel(), records: diagnostics.records() }, null, 2), 'text');
        log.info('diagnostics.copy', '已复制当前页面最近的诊断日志');
        root.querySelector('#sse-copy-logs').textContent = t('已复制');
      } catch (error) {
        log.error('diagnostics.copy', '复制诊断日志失败', { error });
        root.querySelector('#sapx-adv').open = true;
        root.querySelector('#sse-error').textContent = t('日志复制失败，请重试。');
      }
    });
    return root;
  }

  function openSettingsUI() {
    const log = diagnostics.scope('settings');
    log.debug('panel.open', '打开设置', { level: diagnostics.getLevel() });
    const root = ensureSettingsUI();
    const select = root.querySelector('#sapx-region-select');
    const showCode = root.querySelector('#sapx-show-code');
    const adv = root.querySelector('#sapx-adv');
    adv.removeAttribute('open');
    const cur = getTargetRegion();
    select.replaceChildren(...REGIONS.map(region => {
      const option = document.createElement('option');
      option.value = region.id;
      option.textContent = i18n.currencyName(region);
      return option;
    }));
    select.value = cur.id;
    showCode.checked = getShowRegionCode();
    const field = id => root.querySelector('#sse-' + id);
    const settings = conversion.setting;
    field('language').value = i18n.preference;
    field('recovery').textContent = conversion.recoveryMessage || '';
    const originalCurrency = document.createElement('option');
    originalCurrency.value = '';
    originalCurrency.textContent = t('使用地区原币');
    const currencyOptions = [...new Set(conversion.countries.map(country => country.currencyCode))].sort();
    field('extra-currency').replaceChildren(originalCurrency, ...currencyOptions.map(currency => {
      const option = document.createElement('option');
      option.value = currency;
      option.textContent = currency;
      return option;
    }));
    field('extra-currency').value = currencyOptions.includes(settings.regionalDisplayCurrency) ? settings.regionalDisplayCurrency : '';
    field('extra-enabled').checked = GM_getValue('sse_extra_enabled', true);
    field('convert-enabled').checked = GM_getValue('sse_convert_enabled', true);
    field('cart-enabled').checked = GM_getValue('sse_cart_enabled', true);
    field('family-enabled').checked = GM_getValue('sse_family_enabled', true);
    field('restrictions-enabled').checked = GM_getValue('sse_restrictions_enabled', true);
    field('wishlist-sale-enabled').checked = GM_getValue('sse_wishlist_sale_enabled', true);
    field('game-hover-enabled').checked = GM_getValue('sse_game_hover_enabled', true);
    field('family-auto').checked = GM_getValue('sse_family_auto', true);
    field('cart-country').checked = GM_getValue('sse_cart_country', false);
    field('convert-region').replaceChildren(...conversion.countries.map(country => {
      const option = document.createElement('option');
      option.value = country.code;
      option.textContent = i18n.countryName(country) + ' (' + country.currencyCode + ')';
      return option;
    }));
    field('convert-region').value = settings.countyCode;
    field('symbol').value = settings.currencySymbol;
    field('position').value = settings.currencySymbolBeforeValue ? 'before' : 'after';
    field('cache-hours').value = settings.rateCacheExpired / 3600000;
    field('restriction-days').value = GM_getValue('sse_restrictions_steam_days', 7);
    field('custom-enabled').checked = settings.useCustomRate;
    field('rate').value = settings.customRate;
    field('disable-market').checked = settings.disableOnMarket;
    field('log').value = diagnostics.getLevel();
    field('copy-logs').textContent = t('复制诊断日志');
    field('error').textContent = '';
    field('rate').disabled = !field('custom-enabled').checked;
    field('custom-enabled').onchange = () => { field('rate').disabled = !field('custom-enabled').checked; };
    root.querySelector('#sapx-save').onclick = () => {
      const hours = Number(field('cache-hours').value);
      const rate = Number(field('rate').value);
      const restrictionDays = Number(field('restriction-days').value);
      if (!Number.isInteger(restrictionDays) || restrictionDays < 1 || restrictionDays > 365) {
        adv.open = true; field('error').textContent = t('Steam 受限补查缓存有效期必须为 1—365 的整数天。'); return;
      }
      if (!Number.isFinite(hours) || hours <= 0 || (field('custom-enabled').checked && (!Number.isFinite(rate) || rate <= 0))) {
        log.warn('save.validate', '设置校验失败', { hours, customRateEnabled: field('custom-enabled').checked, rate });
        adv.open = true;
        field('error').textContent = t('缓存有效期和启用后的自定义汇率必须为大于 0 的数字。');
        return;
      }
      const logLevel = field('log').value;
      try {
        diagnostics.setLevel(logLevel);
        conversion.save({ ...settings,
          countyCode: field('convert-region').value,
          regionalDisplayCurrency: field('extra-currency').value,
          currencySymbol: field('symbol').value,
          currencySymbolBeforeValue: field('position').value === 'before',
          rateCacheExpired: hours * 3600000,
          useCustomRate: field('custom-enabled').checked,
          customRate: Number.isFinite(rate) && rate > 0 ? rate : settings.customRate,
          disableOnMarket: field('disable-market').checked
        });
        GM_setValue('sse_extra_enabled', field('extra-enabled').checked);
        GM_setValue('sse_convert_enabled', field('convert-enabled').checked);
        GM_setValue('sse_cart_enabled', field('cart-enabled').checked);
        GM_setValue('sse_family_enabled', field('family-enabled').checked);
        GM_setValue('sse_restrictions_enabled', field('restrictions-enabled').checked);
        GM_setValue('sse_restrictions_steam_days', restrictionDays);
        GM_setValue('sse_wishlist_sale_enabled', field('wishlist-sale-enabled').checked);
        GM_setValue('sse_game_hover_enabled', field('game-hover-enabled').checked);
        GM_setValue('sse_family_auto', field('family-auto').checked);
        GM_setValue(LANGUAGE_STORAGE_KEY, SUPPORTED_LANGUAGES.includes(field('language').value) ? field('language').value : 'auto');
        GM_setValue('sse_cart_country', field('cart-country').checked);
        GM_setValue(STORAGE_KEY_REGION_ID, select.value);
        GM_setValue(STORAGE_KEY_SHOW_CODE, Boolean(showCode.checked));
        log.info('save.complete', '设置已保存，准备刷新页面', { level: diagnostics.getLevel() });
        log.debug('save.logging', '调试日志已启用');
        location.reload();
      } catch (error) {
        log.error('save.failed', '保存设置失败', { error });
        adv.open = true;
        field('error').textContent = t('保存失败，请重试。');
      }
    };
    root.classList.add('sapx-open');
    if (!settingsModalFocus) settingsModalFocus = activateModalFocus(root.querySelector('.sapx-panel'), { initialFocus: select, onClose: () => closeSettingsUI(root) });
    select.focus();
  }

  // ---- bundle-prices.js ----
  function regionalBundleSession() {
    const page = typeof unsafeWindow === 'undefined' ? window : unsafeWindow;
    return readStoreSession(document, page);
  }

  function readBundleOwnedIds(data, key, optional = false) {
    const value = data?.[key];
    // Steam's subscription/auto-grant fields are optional. PHP-backed
    // responses can also encode an empty collection as {} instead of [].
    if (optional && value == null) return new Set();
    const validId = id => (key === 'rgOwnedPackages' && (id === 0 || id === '0')) || Boolean(itemRef('app', id));
    const fail = reason => {
      regionalLog.debug('bundle.ownership.invalid', '所有权字段无法识别', {
        field: key, reason, format: value == null ? String(value) : Array.isArray(value) ? 'array' : typeof value,
        count: value && typeof value === 'object' ? Object.keys(value).length : undefined,
        invalidEntryType: Array.isArray(value) ? typeof value.find(id => !validId(id)) : undefined
      });
      throw invalidResponse('已拥有游戏数据不完整：' + key + ' (' + reason + ')');
    };
    let ids;
    if (Array.isArray(value)) ids = value;
    else if (Object.prototype.toString.call(value) === '[object Object]') {
      const entries = Object.entries(value);
      if (entries.some(([id, owned]) => !validId(id) || ![true, false, 1, 0].includes(owned))) fail('ID 映射无效');
      ids = entries.filter(([, owned]) => owned === true || owned === 1).map(([id]) => id);
    }
    if (!ids) fail('缺少列表');
    if (ids.some(id => !validId(id))) fail('列表中存在无效 ID');
    // Package 0 is a system subscription, not a purchasable bundle component.
    // Keep real package IDs strict without rejecting the entire library.
    return new Set(ids.filter(id => id !== 0 && id !== '0').map(id => itemRef('app', id).id));
  }

  const bundleOwnershipCache = createAsyncCache({ ttl: 300000, retryDelay: 10000, maxEntries: 4,
    load: async (steamid, signal) => {
      const accountid = BigInt(steamid) - 76561197960265728n;
      if (accountid <= 0n || accountid > 4294967295n) throw invalidResponse('无法确认当前账号');
      const { data } = await fetchJson('https://store.steampowered.com/dynamicstore/userdata/?id=' + accountid,
        { credentials: 'include', signal });
      const sets = { packagesKnown: data?.rgOwnedPackages != null };
      for (const key of ['rgOwnedApps', 'rgOwnedPackages', 'rgMasterSubApps', 'rgAutoGrantApps']) {
        sets[key] = readBundleOwnedIds(data, key, key !== 'rgOwnedApps');
      }
      return sets;
    }
  });

  const bundleCartCache = createAsyncCache({ ttl: 5000, retryDelay: 1000, maxEntries: 4,
    load: async (steamid, session, signal) => {
      if (!/^[A-Z]{2}$/.test(session.country)) throw invalidResponse('无法确认购物车捆绑包的购买用途');
      const { cart } = await requestBrowserCart('GetCart', session.country, undefined, signal);
      return cart.line_items;
    }
  });

  async function bundlePurchaseMode(bundleid, session, signal) {
    if (!isCartPage()) return 'self';
    // Cart capsules have no line-item ID. When the same bundle is both a gift
    // and a self purchase, do not guess which recipient belongs to a row.
    const lines = (await bundleCartCache.get(session.steamid, session, signal))
      .filter(line => String(line.bundleid) === String(bundleid));
    if (!lines.length) throw invalidResponse('购物车捆绑包已变更');
    const gifts = lines.filter(line => line.flags?.is_gift === true);
    if (gifts.length && gifts.length !== lines.length) throw invalidResponse('同一捆绑包有不同收礼人，无法确认补齐价');
    return gifts.length ? 'gift' : 'self';
  }

  async function readRegionalBundleDetails(bundleid, cc, signal) {
    // An anonymous request keeps account-country cookies from overriding cc.
    const html = await requestQueue.enqueue(() => gmGet('https://store.steampowered.com/bundle/' + bundleid + '/?cc=' + cc + '&l=english',
      { signal, anonymous: true, retries: 2 }), { signal });
    const doc = new DOMParser().parseFromString(html, 'text/html');
    if (readStoreSession(doc).country !== cc) throw invalidResponse('捆绑包页面返回的地区不符');
    const holder = doc.querySelector('[data-ds-bundleid="' + bundleid + '"][data-ds-bundle-data]');
    let data;
    try { data = JSON.parse(holder?.getAttribute('data-ds-bundle-data') || 'null'); }
    catch (_) { throw invalidResponse('捆绑包组成数据不可解析'); }
    const increment = Number(html.match(/SetCurrencyMinPriceIncrement\(\s*(\d+)\s*\)/)?.[1]);
    if (!data || !Number.isSafeInteger(increment) || increment < 1) throw invalidResponse('缺少捆绑包组成或币种舍入规则');
    return { data, increment };
  }

  const bundleDetailsCache = createAsyncCache({ ttl: 300000, retryDelay: 10000, maxEntries: 100,
    load: (key, bundleid, cc, signal) => readRegionalBundleDetails(bundleid, cc, signal)
  });

  function selectBundleCompletionItems(details, ownership) {
    const { data, increment } = details;
    if (![false, 0].includes(data.m_bMustPurchaseAsSet) || data.m_bIsCommercial ||
        !Array.isArray(data.m_rgItems) || !data.m_rgItems.length ||
        !Number.isSafeInteger(increment) || increment < 1) throw invalidResponse('无法确认捆绑包补齐规则');
    const remaining = [];
    const seen = new Set();
    for (const item of data.m_rgItems) {
      const ref = itemRef('package', item.m_nPackageID);
      const apps = item.m_rgIncludedAppIDs;
      if (!ref || seen.has(ref.id) || !Array.isArray(apps) || apps.some(id => !itemRef('app', id))) {
        throw invalidResponse('捆绑包套餐组成不完整');
      }
      seen.add(ref.id);
      const owned = ownership.rgOwnedPackages.has(ref.id) || (apps.length > 0 && apps.every(id =>
        ownership.rgOwnedApps.has(String(id)) && !ownership.rgMasterSubApps.has(String(id)) &&
        !ownership.rgAutoGrantApps?.has(String(id))));
      if (owned) continue;
      if (!apps.length && ownership.packagesKnown === false) throw invalidResponse('该套餐缺少游戏列表，无法确认所有权');
      remaining.push(item);
    }
    return remaining;
  }

  function calculateBundleCompletion(details, ownership, currency) {
    const { data, increment } = details;
    const remaining = selectBundleCompletionItems(details, ownership);
    let initialCents = 0, finalCents = 0;
    for (const item of remaining) {
      // Steam supplies each package's bundle-discounted amount. Reusing it
      // preserves package discounts and per-package rounding.
      const base = item.m_nBasePriceInCents;
      const final = item.m_nFinalPriceWithBundleDiscount;
      if (!Number.isSafeInteger(base) || base < 0 || !Number.isSafeInteger(final) || final < 0 || final > base) {
        throw invalidResponse('缺少未拥有套餐的地区价格');
      }
      initialCents += base;
      finalCents += final;
      if (!Number.isSafeInteger(initialCents) || !Number.isSafeInteger(finalCents)) throw invalidResponse('捆绑包价格超出有效范围');
    }
    finalCents = Math.round(finalCents / increment) * increment;
    // Steam's *_in_cents uses hundredths even for JPY/KRW. Regional prices
    // and the cart summary use the currency's actual minor-unit scale.
    const scale = Math.pow(10, getCurrencyFractionDigits(currency)) / 100;
    const initial = Math.round(initialCents * scale), final = Math.round(finalCents * scale);
    return { ...normalizePrice({ currency, initial, final,
      initialFormatted: formatMinorToCurrency(initial, currency), finalFormatted: formatMinorToCurrency(final, currency) }),
      completion: true, excluded: data.m_rgItems.length - remaining.length, remaining: remaining.length };
  }

  async function personalizeRegionalBundle(bundleid, cc, currency, option, fullPrice, signal = regionalScope?.signal) {
    if (option.must_purchase_as_set === true) return fullPrice;
    const session = regionalBundleSession();
    if (!session.steamid || session.steamid === '0') return fullPrice;
    if (option.must_purchase_as_set !== false) throw invalidResponse('捆绑包未返回补齐类型');
    if (await bundlePurchaseMode(bundleid, session, signal) === 'gift') {
      // A recipient's library is not the buyer's library.
      return { ...fullPrice, fullBundle: true };
    }
    const [details, ownership] = await Promise.all([
      bundleDetailsCache.get(bundleid + ':' + cc, bundleid, cc, signal), bundleOwnershipCache.get(session.steamid, signal)
    ]);
    if (regionalBundleSession().steamid !== session.steamid) throw invalidResponse('计算期间账号已变更');
    if (selectBundleCompletionItems(details, ownership).length === details.data.m_rgItems.length) {
      regionalLog.debug('bundle.full', '无已拥有套餐，使用接口整包价格', { bundleid, cc });
      return fullPrice;
    }
    const price = calculateBundleCompletion(details, ownership, currency);
    regionalLog.debug('bundle.completion', '目标地区补齐价格已计算', {
      bundleid, cc, excluded: price.excluded, remaining: price.remaining, final: price.finalFormatted
    });
    return price;
  }

  // ---- regional-prices.js ----
  const regionalLog = diagnostics.scope('regional-prices');
  const currencyDigitsCache = new Map();

  function getCurrencyFractionDigits(currency) {
    if (currencyDigitsCache.has(currency)) return currencyDigitsCache.get(currency);
    let digits = 2;
    try { digits = new Intl.NumberFormat('en-US', { style: 'currency', currency }).resolvedOptions().maximumFractionDigits; } catch (e) {}
    currencyDigitsCache.set(currency, digits);
    return digits;
  }

  function formatMinorToCurrency(minor, currency) {
    const fd = getCurrencyFractionDigits(currency);
    const major = minor / Math.pow(10, fd);
    try { return new Intl.NumberFormat(i18n.locale, { style: 'currency', currency }).format(major); } catch (e) { return String(major.toFixed(fd)) + ' ' + currency; }
  }

  function steamCentsToMinor(cents, currency) {
    // Steam returns hundredths even for currencies such as JPY.
    if (!Number.isSafeInteger(cents) || cents < 0) throw invalidResponse('地区价格金额无效');
    return Math.round(cents * Math.pow(10, getCurrencyFractionDigits(currency)) / 100);
  }

  async function formatRegionalDisplayPrice(minor, source, original) {
    const target = conversion.setting.regionalDisplayCurrency;
    if (!target || source === target) return original;
    try {
      const quote = minor === 0 ? { rate: 1 } : conversion.getRateQuote ? await conversion.getRateQuote(source, target) : { rate: await conversion.getRate(source, target) };
      const rate = quote.rate;
      const amount = minor / Math.pow(10, getCurrencyFractionDigits(source)) / rate;
      if (!(rate > 0) || !Number.isFinite(amount)) throw new Error('换算金额无效');
      return '≈ ' + new Intl.NumberFormat(i18n.locale, { style: 'currency', currency: target, currencyDisplay: 'code' }).format(amount) +
        (quote.stale ? t('（旧汇率 {date}）', { date: new Date(quote.updatedAt).toLocaleString(i18n.locale) }) : '');
    } catch (error) {
      regionalLog.debug('conversion.fallback', '额外地区汇率不可用，显示原币价格', { source, target, error });
      return original;
    }
  }

  const priceCache = new Map();
  const pendingPrices = new Map();
  const pendingElements = new WeakMap();
  const CACHE_TTL_MS = 5 * 60 * 1000;
  let regionalScope;
  let summaryRevision = 0;
  const enhancedItems = new WeakMap();

  function cacheGet(key) {
    const v = priceCache.get(key);
    if (!v) return undefined;
    if (Date.now() - v.ts > CACHE_TTL_MS) { priceCache.delete(key); return undefined; }
    return v.value;
  }

  function cacheSet(key, value) {
    priceCache.set(key, { ts: Date.now(), value });
    if (priceCache.size > 1000) priceCache.delete(priceCache.keys().next().value);
  }

  function normalizePrice(o) {
    if (!Number.isSafeInteger(o.final) || o.final < 0 || !Number.isSafeInteger(o.initial) || o.initial < 0 ||
        !/^[A-Z]{3}$/.test(o.currency || '')) throw invalidResponse('地区价格字段无效');
    return {
      ok: true,
      status: 'priced',
      currency: o.currency,
      final: o.final,
      initial: o.initial,
      finalFormatted: typeof o.finalFormatted === 'string' && o.finalFormatted || formatMinorToCurrency(o.final, o.currency),
      initialFormatted: typeof o.initialFormatted === 'string' && o.initialFormatted || formatMinorToCurrency(o.initial, o.currency),
      discountPercent: o.discountPercent
    };
  }

  function regionalStoreItemStatus(item, currency) {
    if (!item) return null;
    for (const field of ['unvailable_for_country_restriction', 'is_free']) {
      if (item[field] != null && typeof item[field] !== 'boolean') throw invalidResponse('商品可用状态无效');
    }
    // Steam's field name is misspelled. Check it before is_free: free games can also be region locked.
    if (item.unvailable_for_country_restriction === true) return { ok: false, status: 'region-locked' };
    if (item.is_free === true) return { ...normalizePrice({ currency, final: 0, initial: 0,
      finalFormatted: 'Free', initialFormatted: 'Free' }), status: 'free', free: true };
    return null;
  }

  async function getRegionalStoreItem(type, id, cc, signal, pending) {
    const payload = {
      ids: [{ [itemField({ type, id })]: parseInt(id, 10) }],
      context: { language: 'schinese', country_code: cc, steam_realm: 1 },
      data_request: { include_all_purchase_options: true }
    };
    const url = 'https://api.steampowered.com/IStoreBrowseService/GetItems/v1/?input_json=' + encodeURIComponent(JSON.stringify(payload));
    const text = await requestRegionalPrice(url, signal, pending);
    return validateStoreItems(JSON.parse(text))[0] || null;
  }

  function requestRegionalPrice(url, signal, pending) {
    const controller = pending?.queueController;
    if (pending && !pending.eager && !pending.viewers.size) {
      throw requestError('aborted', '价格查询已取消');
    }
    if (pending) pending.waiting = true;
    return requestQueue.enqueue(() => {
      if (pending) pending.waiting = false;
      // Viewport exits cancel queue entries. In-flight fetches use the feature signal.
      return gmGet(url, { signal, retries: 2 });
    }, { signal: controller?.signal ?? signal });
  }

  async function getAppPrice(appid, cc, currencyFallback, signal = regionalScope?.signal, pending) {
    // Steam returns is_free under the basic filter and omits price_overview for free apps.
    const url = 'https://store.steampowered.com/api/appdetails?appids=' + appid + '&cc=' + cc + '&filters=basic,price_overview';
    const text = await requestRegionalPrice(url, signal, pending);
    const parsed = JSON.parse(text);
    const block = parsed && parsed[String(appid)];
    if (!block || typeof block.success !== 'boolean') throw invalidResponse('商品详情响应结构无效');
    if (!block.success) return regionalStoreItemStatus(await getRegionalStoreItem('app', appid, cc, signal, pending), currencyFallback);
    const data = block.data;
    if (!data || typeof data !== 'object' || Array.isArray(data)) throw invalidResponse('商品详情数据无效');
    if (data.is_free != null && typeof data.is_free !== 'boolean') throw invalidResponse('免费商品标记无效');
    if (data.is_free === true) return { ...normalizePrice({ currency: currencyFallback, final: 0, initial: 0, finalFormatted: 'Free', initialFormatted: 'Free' }), status: 'free', free: true };
    const po = data.price_overview;
    if (!po) return regionalStoreItemStatus(await getRegionalStoreItem('app', appid, cc, signal, pending), currencyFallback);
    return normalizePrice({
      currency: po.currency,
      final: steamCentsToMinor(po.final, po.currency),
      initial: steamCentsToMinor(po.initial, po.currency),
      finalFormatted: po.final_formatted,
      initialFormatted: po.initial_formatted || po.final_formatted,
      discountPercent: po.discount_percent
    });
  }

  async function getPackagePrice(packageid, cc, currencyFallback, signal = regionalScope?.signal, pending) {
    try {
      const item = await getRegionalStoreItem('package', packageid, cc, signal, pending);
      if (item) {
        const status = regionalStoreItemStatus(item, currencyFallback);
        if (status) return status;
        let po = item.best_purchase_option;
        if (!po && item.purchase_options && item.purchase_options.length > 0) {
          po = item.purchase_options.find(o => o.final_price_in_cents !== undefined) || item.purchase_options[0];
        }
        if (po && po.final_price_in_cents !== undefined) {
          if (!po.currency_code || po.currency_code === currencyFallback) {
            const final = parseInt(po.final_price_in_cents, 10);
            const initial = parseInt(po.original_price_in_cents || po.final_price_in_cents, 10);
            return normalizePrice({
              currency: po.currency_code || currencyFallback,
              final: steamCentsToMinor(final, currencyFallback),
              initial: steamCentsToMinor(initial, currencyFallback),
              finalFormatted: po.formatted_final_price,
              initialFormatted: po.formatted_original_price || po.formatted_final_price,
              discountPercent: po.discount_pct
            });
          }
        }
      }
    } catch (error) { if (error.kind === 'aborted') throw error; regionalLog.debug('package.fallback', '套餐接口失败，尝试备用接口', { packageid, cc, error }); }

    try {
      const url = 'https://store.steampowered.com/api/packagedetails?packageids=' + packageid + '&cc=' + cc;
      const text = await requestRegionalPrice(url, signal, pending);
      const parsed = JSON.parse(text);
      const block = parsed && parsed[String(packageid)];
      if (!block || typeof block.success !== 'boolean') throw invalidResponse('套餐详情响应结构无效');
      if (!block.success) return null;
      const p = (block.data && (block.data.price || block.data.price_overview)) || null;
      if (!p) return null;
      const currency = p.currency || currencyFallback;
      const final = steamCentsToMinor(p.final, currency);
      const initial = steamCentsToMinor(p.initial, currency);
      return normalizePrice({
        currency,
        final,
        initial,
        finalFormatted: p.final_formatted || formatMinorToCurrency(final, currency),
        initialFormatted: p.initial_formatted || formatMinorToCurrency(initial, currency),
        discountPercent: p.discount_percent
      });
    } catch (e) {
      regionalLog.debug('package.unavailable', '备用套餐接口失败', { packageid, cc, error: e });
      throw e;
    }
  }

  async function getBundlePrice(bundleid, cc, currencyFallback, signal = regionalScope?.signal, pending) {
    const item = await getRegionalStoreItem('bundle', bundleid, cc, signal, pending);
    if (!item) return null;
    const status = regionalStoreItemStatus(item, currencyFallback);
    if (status) return status;
    let po = item.best_purchase_option;
    if (!po && item.purchase_options && item.purchase_options.length > 0) {
      po = item.purchase_options.find(o => o.final_price_in_cents !== undefined) || item.purchase_options[0];
    }
    if (!po) return null;

    if (po.currency_code && po.currency_code !== currencyFallback) {
      return null;
    }

    const finalMinor = parseInt(po.final_price_in_cents, 10);
    const initialMinor = parseInt(po.original_price_in_cents, 10);
    if (!Number.isFinite(finalMinor)) return null;

    const fullPrice = normalizePrice({
      currency: po.currency_code || currencyFallback,
      final: steamCentsToMinor(finalMinor, currencyFallback),
      initial: steamCentsToMinor(Number.isFinite(initialMinor) ? initialMinor : finalMinor, currencyFallback),
      finalFormatted: po.formatted_final_price,
      initialFormatted: po.formatted_original_price || po.formatted_final_price,
      discountPercent: po.discount_pct
    });
    return personalizeRegionalBundle(bundleid, cc, currencyFallback, po, fullPrice, signal);
  }

  let bundleCartRevision = 0;
  function regionalPriceKey(item, region) {
    const base = item.type + ':' + item.id + ':' + region.id;
    if (item.type !== 'bundle') return base;
    return base + ':' + (regionalBundleSession().steamid || 'anonymous') + ':' +
      (isCartPage() ? 'cart:' + bundleCartRevision : 'store');
  }

  function getPriceForItem(item, region, viewer) {
    if (viewer?.aborted) return Promise.reject(requestError('aborted', '价格查询已取消'));
    const key = regionalPriceKey(item, region);
    let pending = pendingPrices.get(key);
    if (pending) regionalLog.debug('price.join', '复用进行中的价格查询', { item: key });
    else {
      pending = { viewers: new Map(), eager: false, waiting: false, queueController: new AbortController() };
      pendingPrices.set(key, pending);
    }
    if (!viewer) pending.eager = true;
    else if (!pending.viewers.has(viewer)) {
      const leave = () => {
        pending.viewers.delete(viewer);
        if (pending.waiting && !pending.eager && !pending.viewers.size) {
          if (pendingPrices.get(key) === pending) pendingPrices.delete(key);
          pending.queueController.abort();
        }
      };
      pending.viewers.set(viewer, leave);
      viewer.addEventListener('abort', leave, { once: true });
    }
    pending.promise ??= fetchPriceForItem(item, region, key, pending).finally(() => {
      if (pendingPrices.get(key) === pending) pendingPrices.delete(key);
      for (const [signal, leave] of pending.viewers) signal.removeEventListener('abort', leave);
      pending.viewers.clear();
    });
    return pending.promise;
  }

  async function fetchPriceForItem(item, region, key, pending) {
    const cached = cacheGet(key);
    if (cached !== undefined) { regionalLog.debug('cache.hit', '命中价格缓存', { item: key }); return cached; }
    const task = regionalLog.begin('price.fetch', { item: key });
    const scope = regionalScope;
    let failure;
    let unavailable = { ok: false, status: 'no-quote' };
    for (const cc of region.ccCandidates) {
      task.debug('candidate', '读取候选地区', { cc });
      try {
        if (scope?.active === false) throw requestError('aborted', '价格查询已取消');
        let res = null;
        if (item.type === 'app') res = await getAppPrice(item.id, cc, region.currency, scope?.signal, pending);
        else if (item.type === 'package') res = await getPackagePrice(item.id, cc, region.currency, scope?.signal, pending);
        else if (item.type === 'bundle') res = await getBundlePrice(item.id, cc, region.currency, scope?.signal, pending);
        if (scope?.active === false) throw requestError('aborted', '价格查询已取消');
        if (res?.status === 'region-locked') unavailable = res;
        if (res && res.ok) {
          if (item.type === 'bundle' || !res.currency || res.currency === region.currency) {
            cacheSet(key, res);
            task.end('地区价格读取成功', { item: key, country: cc });
            return res;
          }
        }
      } catch (error) {
        if (error.kind === 'aborted') { task.cancel('查询取消'); throw error; }
        failure = error;
        task.debug('candidate.failed', '候选地区价格读取失败', { item: key, country: cc, error });
      }
    }
    if (failure) { task.fail(failure); throw failure; }
    cacheSet(key, unavailable);
    task.end('没有可用地区价格', { item: key, available: false, status: unavailable.status });
    return unavailable;
  }

  async function getCartRegionalPrice(item, region, viewer) {
    const price = await getPriceForItem(item, region, viewer);
    if (price?.status !== 'region-locked') return price;
    const page = typeof unsafeWindow === 'undefined' ? window : unsafeWindow;
    const session = readStoreSession(document, page);
    try {
      const country = session.country;
      const currency = conversion.getCountryInfo?.(country)?.currencyCode;
      if (!/^[A-Z]{2}$/.test(country) || !currency || region.ccCandidates.includes(country)) {
        throw invalidResponse('无法确认锁区商品的当前地区价格');
      }
      const source = await getPriceForItem(item, { id: 'account:' + country, currency, ccCandidates: [country] }, viewer);
      if (!source?.ok || source.currency !== currency) throw invalidResponse('当前地区没有可用价格');
      const quote = currency === region.currency || source.initial === 0 && source.final === 0
        ? { rate: 1 } : await conversion.getRateQuote(currency, region.currency);
      if (!Number.isFinite(quote.rate) || quote.rate <= 0) throw invalidResponse('锁区商品换算汇率无效');
      if (viewer?.aborted) throw requestError('aborted', '价格查询已取消');
      const current = readStoreSession(document, page);
      if (current.steamid !== session.steamid || current.country !== country) throw invalidResponse('换算期间账号地区已变更');
      const scale = Math.pow(10, getCurrencyFractionDigits(region.currency) - getCurrencyFractionDigits(currency));
      return { ...source, ...normalizePrice({ currency: region.currency,
        initial: Math.round(source.initial / quote.rate * scale), final: Math.round(source.final / quote.rate * scale) }),
        free: false, status: 'region-locked', regionalFallback: { country, currency, stale: quote.stale, updatedAt: quote.updatedAt } };
    } catch (error) {
      if (error.kind === 'aborted') throw error;
      regionalLog.debug('cart.locked-fallback.failed', '锁区商品的当前地区价格换算暂不可用', { item, error });
      return { ...price, fallbackFailed: true };
    }
  }

  function isOriginalPriceElement(el) {
    if (el.classList.contains('discount_original_price') ||
        el.classList.contains('StoreOriginalPrice') ||
        el.tagName === 'STRIKE' ||
        !!el.closest('strike')) return true;
    try {
      const style = window.getComputedStyle(el);
      if ((style.textDecorationLine || '').includes('line-through')) return true;
      const parent = el.parentElement;
      if (parent) {
        const ps = window.getComputedStyle(parent);
        if ((ps.textDecorationLine || '').includes('line-through')) return true;
      }
    } catch (e) {}
    return false;
  }

  function upsertExtraInside(priceEl, region, formatted, price) {
    let span = priceEl.querySelector('.' + EXTRA_CLASS);
    const kind = price?.completion ? t('预计补齐 ') : price?.fullBundle ? t('整包 ') : '';
    let display = kind + formatted;
    if (price?.regionalFallback) {
      const fallback = price.regionalFallback;
      display = t('锁区 · 按当前地区 {country} 价格换算：{price}', { country: fallback.country,
        price: (formatted.startsWith('≈') ? '' : '≈ ') + display });
      if (fallback.stale) display += t('（旧汇率 {date}）', { date: new Date(fallback.updatedAt).toLocaleString(i18n.locale) });
    }
    const text = '(' + (getShowRegionCode() ? region.short + ' ' : '') + display + ')';
    if (!span) {
      span = document.createElement('span');
      span.className = EXTRA_CLASS;
      span.setAttribute(MARK_ATTR, region.id);
      span.textContent = text;
      span.style.textDecoration = 'none';
      priceEl.appendChild(span);
    } else {
      span.setAttribute(MARK_ATTR, region.id);
      span.textContent = text;
      span.style.textDecoration = 'none';
    }
  }

  const quoteStatusTimes = new WeakMap();
  function markRegionalQuoteStatus(priceEl, region, status) {
    let badge = priceEl.querySelector('.sapx-region-status');
    if (!badge) {
      badge = document.createElement('span');
      priceEl.appendChild(badge);
    }
    const locked = status === 'region-locked' || status === 'region-locked-fallback-failed';
    badge.className = 'sapx-region-status' + (locked ? ' sapx-region-locked' : '');
    badge.textContent = status === 'region-locked-fallback-failed' ? t('锁区 · 当前地区价格换算暂不可用')
      : locked ? t('锁区') : status === 'request-failed' ? t('价格暂时无法确认') : t('未取得报价');
    badge.setAttribute(MARK_ATTR, region.id);
    quoteStatusTimes.set(badge, Date.now() + (status === 'request-failed' || status === 'region-locked-fallback-failed' ? 30000 : CACHE_TTL_MS));
  }

  function inferCartItem(row) {
    // The capsule links to the cart item. Other links can point to included apps
    // or to a different edition suggested by Steam.
    const capsule = row.querySelector(CART_ITEM_CAPSULE);
    for (const [type, attr] of [['bundle', 'data-ds-bundleid'], ['package', 'data-ds-packageid']]) {
      const ref = itemRef(type, row.getAttribute(attr)) || itemRef(type, capsule?.getAttribute(attr));
      if (ref) return ref;
    }
    if (capsule) return itemFromLink(capsule.getAttribute('href'));
    return itemRef('app', row.getAttribute('data-ds-appid')) ||
      itemRef('app', row.getAttribute('data-app-id')) || inferItemFromScope(row);
  }

  function inferRegionalPriceItem(priceEl) {
    if (isCartPage()) {
      const row = priceEl.closest(CART_ITEM_ROW) || priceEl.closest(CART_ITEM_WRAPPER);
      if (row) return inferCartItem(row);
    }
    return inferItemFromScope(priceEl);
  }

  async function enhancePriceElement(priceEl, forceType = 'auto', viewer) {
    if (viewer?.aborted || !priceEl || priceEl.nodeType !== 1 || priceEl.classList.contains(EXTRA_CLASS)) return;
    const txt = priceEl.textContent.trim();
    if (!txt || /^-\d+%$/.test(txt) || txt.length > 120) return;
    const region = getTargetRegion();
    const item = inferRegionalPriceItem(priceEl);
    const identity = item ? regionalPriceKey(item, region) : null;
    if (enhancedItems.get(priceEl) !== identity) {
      priceEl.querySelectorAll('.' + EXTRA_CLASS + ', .sapx-region-status, .sapx-region-locked').forEach(node => node.remove());
    }
    if (!item) return;
    const exist = priceEl.querySelector('.' + EXTRA_CLASS);
    if (exist && exist.getAttribute(MARK_ATTR) === region.id) return;

    const quoteStatus = priceEl.querySelector('.sapx-region-status');
    if (quoteStatus && quoteStatus.getAttribute(MARK_ATTR) === region.id && quoteStatusTimes.get(quoteStatus) > Date.now()) return;

    const scope = regionalScope;
    const previous = pendingElements.get(priceEl);
    if (previous && previous.scope === scope && previous.identity === identity && previous.viewer === viewer) return;
    const attempt = { scope, identity, viewer };
    pendingElements.set(priceEl, attempt);
    const wantInitial = forceType === 'initial' || (forceType === 'auto' && isOriginalPriceElement(priceEl));
    let price, formatted;
    try {
      price = await (isCartPage() ? getCartRegionalPrice(item, region, viewer) : getPriceForItem(item, region, viewer));
      if (!priceEl.isConnected || scope?.active === false || viewer?.aborted) return;
      if (price?.ok) {
        formatted = price.free ? t('Free') : wantInitial ? (price.initialFormatted || price.finalFormatted) : price.finalFormatted;
        if (formatted && !price.free) {
          formatted = await formatRegionalDisplayPrice(wantInitial ? price.initial : price.final, price.currency, formatted);
        }
      }
    } catch (error) {
      if (error.kind === 'aborted') throw error;
      price = { ok: false, status: 'request-failed' };
      regionalLog.debug('price.unconfirmed', '价格暂时无法确认', { item, error });
    }
    finally { if (pendingElements.get(priceEl) === attempt) pendingElements.delete(priceEl); }
    if (!priceEl.isConnected || scope?.active === false || viewer?.aborted || getTargetRegion().id !== region.id) return;
    const current = inferRegionalPriceItem(priceEl);
    if (!current || regionalPriceKey(current, region) !== identity) { scheduleScan(); return; }
    enhancedItems.set(priceEl, identity);
    if (!price || !price.ok) {
      markRegionalQuoteStatus(priceEl, region, price?.fallbackFailed ? 'region-locked-fallback-failed' : price?.status);
      regionalLog.debug('render.no-quote', '地区报价状态已显示', { item, region: region.id, status: price?.status });
      return;
    }
    priceEl.querySelector('.sapx-region-locked')?.remove();
    priceEl.querySelector('.sapx-region-status')?.remove();

    if (!formatted) return;

    upsertExtraInside(priceEl, region, formatted, price);
    regionalLog.debug('render.price', '地区价格已显示', { item, region: region.id, kind: wantInitial ? 'initial' : 'final' });
  }

  function getRegionalCartRows() {
    // Steam's outer button also wraps skeletons and the empty-cart message.
    // Count each real row once, with a fallback for the older cart markup.
    return Array.from(document.querySelectorAll(PAGE_ADAPTERS.cart.rows)).filter(row =>
      row.matches(CART_ITEM_ROW) || (!row.querySelector(CART_ITEM_ROW) &&
        Boolean(row.querySelector(CART_ITEM_PRICES))));
  }

  async function updateCartSummary() {
    if (!isCartPage()) return;
    const revision = ++summaryRevision;
    const scope = regionalScope;
    const path = location.pathname;
    const region = getTargetRegion();
    const items = getRegionalCartRows();
    const totalValue = Array.from(document.querySelectorAll('.i1XZFikuzME- .n9HLAjXXhvI-'))
      .find(element => element.getClientRects().length > 0) || document.querySelector('.i1XZFikuzME- .n9HLAjXXhvI-');
    const totalRow = totalValue?.closest('._1mIUrXeHG3k-') || Array.from(document.querySelectorAll('.i1XZFikuzME- > div'))
      .find(row => /预计总额|estimated total|推定合計|見積合計|小計/i.test(row.textContent));
    if (!items.length || !totalRow) {
      document.getElementById(CART_SUMMARY_ID)?.remove();
      regionalLog.debug('summary.wait', '购物车汇总等待页面节点', { items: items.length, totalRow: Boolean(totalRow) });
      if (items.length) scheduleCartSummaryRetry();
      return;
    }

    let sumMinor = 0;
    let missingCount = 0;
    let lockedCount = 0;

    const refs = items.map(inferCartItem);
    const results = await Promise.all(refs.map(async item => {
      if (!item) return {};
      try { return { price: await getCartRegionalPrice(item, region) }; }
      catch (_) { return { failed: true }; }
    }));
    if (revision !== summaryRevision || scope?.active === false || location.pathname !== path ||
        getTargetRegion().id !== region.id || !totalRow.isConnected) return;
    const unidentified = refs.filter(item => !item).length;
    let failed = 0;
    let priced = 0;
    let completionCount = 0;
    let fullBundleCount = 0;
    let fallbackCount = 0;
    let staleFallbackAt;
    for (const result of results) {
      if (result.failed) failed++;
      else if (result.price?.ok && Number.isFinite(result.price.final)) {
        sumMinor += result.price.final;
        priced++;
        if (result.price.completion) completionCount++;
        if (result.price.fullBundle) fullBundleCount++;
        if (result.price.regionalFallback) {
          fallbackCount++;
          if (result.price.regionalFallback.stale) staleFallbackAt = Math.min(staleFallbackAt ?? Infinity, result.price.regionalFallback.updatedAt);
        }
      } else if (result.price?.status === 'region-locked') lockedCount++;
      else if (result.price === null || result.price?.status === 'no-quote') missingCount++;
    }

    let totalText = priced ? await formatRegionalDisplayPrice(sumMinor, region.currency, formatMinorToCurrency(sumMinor, region.currency)) : '—';
    if (fallbackCount && !totalText.startsWith('≈')) totalText = '≈ ' + totalText;
    if (revision !== summaryRevision || scope?.active === false || location.pathname !== path ||
        getTargetRegion().id !== region.id || !totalRow.isConnected) return;
    const currentRows = getRegionalCartRows();
    if (currentRows.length !== items.length || currentRows.some((row, i) => row !== items[i] ||
        itemKey(inferCartItem(row) || {}) !== itemKey(refs[i] || {}))) return;

    let box = document.getElementById(CART_SUMMARY_ID);
    if (!box || !box.isConnected) {
      box = document.createElement('div');
      box.id = CART_SUMMARY_ID;
      totalRow.after(box);
    }

    const unknownCount = unidentified + failed;
    const partial = priced > 0 && priced < items.length;
    const title = fallbackCount ? (partial ? t('目标地区预估小计（含锁区换算）') : t('目标地区预估总额（含锁区换算）'))
      : partial ? t('目标地区已确认小计') : t('目标地区预计付款');
    const label = getShowRegionCode() ? title + ' (' + region.short + ')' : title;

    let html = '<div class="sapx-row"><div class="sapx-label">' + label + '：</div><div class="sapx-value">' + totalText + '</div></div>';
    if (lockedCount > 0) html += '<div class="sapx-warn">' + t('目标地区有 {count} 项锁区，当前地区价格换算暂不可用，未计入预估', { count: lockedCount }) + '</div>';
    if (fallbackCount > 0) html += '<div class="sapx-warn">' + t('含 {count} 项目标地区锁区商品，已按当前账号地区价格换算为目标地区币种计入；仅供预算参考，不代表目标地区可购买', { count: fallbackCount }) + '</div>';
    if (staleFallbackAt != null) html += '<div class="sapx-warn">' + t('锁区商品换算使用旧汇率（{date}）', { date: new Date(staleFallbackAt).toLocaleString(i18n.locale) }) + '</div>';
    if (missingCount > 0) html += '<div class="sapx-warn">' + t('目标地区有 {count} 项未取得报价，未计入小计', { count: missingCount }) + '</div>';
    if (unknownCount > 0) html += '<div class="sapx-warn">' + t('有 {count} 项价格暂时无法确认，未计入小计', { count: unknownCount }) + '</div>';
    if (completionCount > 0) html += '<div class="sapx-warn">' + t('含 {count} 项按当前账号已拥有内容计算的预计补齐价，以 Steam 结算为准', { count: completionCount }) + '</div>';
    if (fullBundleCount > 0) html += '<div class="sapx-warn">' + t('含 {count} 项礼物捆绑包整包价，未按收礼人计算补齐', { count: fullBundleCount }) + '</div>';
    if (box.innerHTML !== html) box.innerHTML = html;
    regionalLog.debug('summary.complete', '购物车额外地区汇总完成', {
      region: region.id,
      total: totalText,
      items: items.length,
      priced,
      completion: completionCount,
      unidentified,
      failed,
      locked: lockedCount,
      lockedFallback: fallbackCount,
      missing: missingCount
    });
  }

  let cartSummaryRetry = null;
  function scheduleCartSummaryRetry() {
    if (cartSummaryRetry || !isCartPage()) return;
    cartSummaryRetry = regionalScope.timeout(() => {
      cartSummaryRetry = null;
      updateCartSummary();
    }, 800);
  }

  function isPriceLeaf(el) {
    if (!el || el.children.length > 0) return false;
    if (el.classList.contains(EXTRA_CLASS)) return false;
    const txt = el.textContent.trim();
    if (!txt || txt.length > 25) return false;
    if (/^-\d+%$/.test(txt)) return false;
    if (/\d{4}年\d+月\d+日/.test(txt)) return false;
    if (/添加时间|发行日期|评测|好评|差评|用户标签|我的类别|添加到购物车|移除|愿望单|优先级/.test(txt)) return false;
    if (!/[\d]|Free|免费/i.test(txt)) return false;
    if (/^\d+$/.test(txt)) return false;
    return true;
  }

  function scanCartFallback(rows, enhance = enhancePriceElement) {
    rows.forEach(row => {
      row.querySelectorAll(CART_ITEM_PRICES)
        .forEach(price => enhance(price));
    });
  }

  function scanWishlistFallback(rows, enhance = enhancePriceElement) {
    rows.forEach(row => {
      let priceLeaves = [];

      const linkContainer = row.querySelector('div[role="link"]');
      if (linkContainer) {
        priceLeaves = Array.from(linkContainer.querySelectorAll('div')).filter(isPriceLeaf);
      }

      if (priceLeaves.length === 0) {
        const seen = new Set();
        row.querySelectorAll('a[href*="/app/"]').forEach(a => {
          Array.from(a.querySelectorAll('div')).forEach(el => {
            if (isPriceLeaf(el) && !seen.has(el)) {
              seen.add(el);
              priceLeaves.push(el);
            }
          });
        });
      }

      if (priceLeaves.length === 0) {
        const seen = new Set();
        Array.from(row.querySelectorAll('div')).forEach(el => {
          if (isPriceLeaf(el) && !seen.has(el)) {
            seen.add(el);
            priceLeaves.push(el);
          }
        });
      }

      if (priceLeaves.length === 0) return;

      if (priceLeaves.length >= 2) {
        enhance(priceLeaves[0], 'initial');
        enhance(priceLeaves[priceLeaves.length - 1], 'final');
      } else if (priceLeaves.length === 1) {
        enhance(priceLeaves[0], 'final');
      }
    });
  }

  let regionalScanner;
  function scheduleScan() { regionalScanner?.scan(); }
  function startObserver() {
    const scope = regionalScope = createFeatureScope('regional-prices');
    scope.own(() => {
      summaryRevision++;
      for (const pending of pendingPrices.values()) pending.queueController.abort();
      pendingPrices.clear();
      bundleCartCache.clear();
      bundleOwnershipCache.clear();
      bundleDetailsCache.clear();
      regionalScanner = null;
      cartSummaryRetry = null;
      document.querySelectorAll('.' + EXTRA_CLASS + ', .sapx-region-status, .sapx-region-locked, #' + CART_SUMMARY_ID).forEach(node => node.remove());
    });
    const safeEnhance = (el, type, viewer) => enhancePriceElement(el, type, viewer).catch(error => {
      if (scope.active && error.kind !== 'aborted') regionalLog.debug('price.unconfirmed', '价格暂时无法确认', { error });
    });
    const cartPage = isCartPage();
    const wishlistPage = isWishlistPage();
    const prices = PRICE_SELECTORS + (cartPage ? ',.i1XZFikuzME-' : '');
    regionalScanner = createDomScanner({ scope, name: 'regional-prices', attributes: ITEM_ATTRIBUTES,
      selector: prices + ',' + PAGE_ADAPTERS.wishlist.rows + ',' + PAGE_ADAPTERS.cart.rows,
      characterData: prices + (cartPage ? ',' + CART_ITEM_PRICES : '') + (wishlistPage ? ',' + PAGE_ADAPTERS.wishlist.rows : ''),
      intersection: cartPage ? undefined : { rootMargin: '200px' },
      process: (elements, visibilitySignal) => {
        for (const el of elements) if (el.matches(PRICE_SELECTORS)) safeEnhance(el, 'auto', visibilitySignal?.(el));
        if (isWishlistPage()) for (const row of elements) {
          if (row.matches(PAGE_ADAPTERS.wishlist.rows)) {
            scanWishlistFallback([row], (el, type) => {
              if (!visibilitySignal || !el.matches(PRICE_SELECTORS)) safeEnhance(el, type, visibilitySignal?.(row));
            });
          }
        }
        if (isCartPage()) scanCartFallback(elements.filter(el => el.matches(PAGE_ADAPTERS.cart.rows)), safeEnhance);
      },
      changed: () => {
        summaryRevision++;
        if (isCartPage()) {
          bundleCartRevision++;
          bundleCartCache.clear();
          for (const key of priceCache.keys()) if (key.startsWith('bundle:')) priceCache.delete(key);
        }
        if (isCartPage()) updateCartSummary().catch(error => regionalLog.debug('summary.failed', '汇总暂不可用', { error }));
      }
    });
    return scope;
  }

  // ---- conversion/settings.js ----
  function createConversionSettings({ Jsons, countyCode2Info }) {
    const log = diagnostics.scope('conversion.settings');
    const STORAGE_KEY_SETTING = 'Storage:Setting';
    class Setting {
      countyCode = 'CN';
      regionalDisplayCurrency = '';
      currencySymbol = '￥';
      currencySymbolBeforeValue = true;
      rateCacheExpired = 3600000;
      useCustomRate = false;
      customRate = 1;
      oldVersion = '0.0.0';
      currVersion = '0.0.0';
      disableOnMarket = false;
    }
    const currencies = new Set([...countyCode2Info.values()].map(info => info.currencyCode));
    const validators = {
      countyCode: value => typeof value === 'string' && countyCode2Info.has(value),
      regionalDisplayCurrency: value => value === '' || (typeof value === 'string' && currencies.has(value)),
      currencySymbol: value => typeof value === 'string' && value.length <= 20 && !/[\x00-\x1f\x7f]/.test(value),
      currencySymbolBeforeValue: value => typeof value === 'boolean',
      rateCacheExpired: value => Number.isSafeInteger(value) && value > 0,
      useCustomRate: value => typeof value === 'boolean',
      customRate: value => typeof value === 'number' && Number.isFinite(value) && value > 0,
      oldVersion: value => typeof value === 'string' && value.length <= 64,
      currVersion: value => typeof value === 'string' && value.length <= 64,
      disableOnMarket: value => typeof value === 'boolean'
    };
    function validateSetting(value) {
      if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('设置结构无效');
      const setting = new Setting();
      for (const key of Object.keys(validators)) {
        if (!Object.hasOwn(value, key)) continue;
        if (!validators[key](value[key])) throw new Error(`设置字段无效：${key}`);
        setting[key] = value[key];
      }
      // Only declared fields are copied, including for __proto__/constructor input.
      return setting;
    }
    const storage = {
      getObjValue(cls, key, fallback) {
        const value = GM_getValue(key);
        if (!value) return fallback;
        return Jsons.readJson(typeof value === 'string' ? JSON.parse(value) : value, cls);
      },
      setObjValue(key, value) { GM_setValue(key, Jsons.toString(value)); },
      deleteValue(key) { GM_deleteValue(key); }
    };
    class SettingManager {
      constructor() { this.setting = this.loadSetting(); }
      loadSetting() {
        let setting;
        let needsSave = false;
        try {
          const raw = GM_getValue(STORAGE_KEY_SETTING);
          setting = raw === undefined ? new Setting() : validateSetting(typeof raw === 'string' ? JSON.parse(raw) : raw);
        } catch (_) {
          setting = new Setting();
          needsSave = true;
          this.recoveryMessage = t('价格转换设置读取失败或已损坏，已恢复该模块默认设置。其他功能可继续使用。');
          log.warn('load.recovered', this.recoveryMessage);
          // Quarantine metadata only: never copy arbitrary stored fields into logs/backups.
          try { GM_setValue(STORAGE_KEY_SETTING + ':recovery', { recoveredAt: Date.now() }); } catch (_) {}
        }
        setting.oldVersion = setting.currVersion;
        setting.currVersion = typeof GM_info !== 'undefined' ? String(GM_info.script?.version || '0.0.0') : '0.0.0';
        if (setting.oldVersion === setting.currVersion) {
          log.debug('load', '读取转换设置', setting);
        } else {
          log.debug('version', '更新设置版本', { previous: setting.oldVersion, current: setting.currVersion });
          needsSave = true;
        }
        if (needsSave) {
          try { storage.setObjValue(STORAGE_KEY_SETTING, setting); }
          catch (_) {
            this.recoveryMessage = t('价格转换设置暂时无法保存，当前使用安全设置；请检查脚本管理器的存储权限。');
            log.warn('load.storage-unavailable', this.recoveryMessage);
          }
        }
        return setting;
      }
      saveSetting(setting) {
        const validated = validateSetting(setting);
        storage.setObjValue(STORAGE_KEY_SETTING, validated);
        this.setting = validated;
        this.recoveryMessage = '';
        log.debug('save', '转换设置已保存', validated);
      }
      setCountyCode(code) {
        if (!countyCode2Info.has(code)) throw Error(`国家代码不存在：${code}`);
        this.setting.countyCode = code;
        this.saveSetting(this.setting);
      }
      setCurrencySymbol(value) { this.setting.currencySymbol = value; this.saveSetting(this.setting); }
      setCurrencySymbolBeforeValue(value) { this.setting.currencySymbolBeforeValue = value; this.saveSetting(this.setting); }
      setRateCacheExpired(value) { this.setting.rateCacheExpired = value; this.saveSetting(this.setting); }
      setUseCustomRate(value) { this.setting.useCustomRate = value; this.saveSetting(this.setting); }
      setCustomRate(value) { this.setting.customRate = value; this.saveSetting(this.setting); }
      reset() { this.saveSetting(new Setting()); }
    }
    SettingManager.instance = new SettingManager();
    return { SettingManager, storage };
  }

  // ---- conversion/rates.js ----
  function createRateService({ storage, getSetting, getContext, fetchRates }) {
    const log = diagnostics.scope('conversion.rates');
    const cacheKey = 'Storage:RateCache';
    class RateCaches {
      caches = new Map();
      getCache(from, to) { return this.caches.get(`${from}:${to}`); }
      setCache(cache) { this.caches.set(`${cache.from}:${cache.to}`, cache); }
    }
    class RateManager {
      memoryCache = null;
      pendingRequests = new Map();
      brokenPairs = new Map();
      refreshAfter = new Map();
      owner = Math.random().toString(36).slice(2);
      readState() {
        try {
          const value = storage.getObjValue(null, 'Storage:RateRequests', {});
          return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
        } catch (_) { return {}; }
      }
      writeState(key, value) {
        const state = this.readState();
        if (value) state[key] = value;
        else if (state[key]?.owner === this.owner) delete state[key];
        const bounded = Object.fromEntries(Object.entries(state).filter(([pair, entry]) =>
          /^[A-Z]{3}:[A-Z]{3}$/.test(pair) && Math.max(entry?.retryAt || 0, entry?.leaseUntil || 0) > Date.now()).slice(-1000));
        try { storage.setObjValue('Storage:RateRequests', bounded); }
        catch (_) { log.warn('throttle.save', '汇率请求冷却状态无法持久化'); }
      }
      quote(cache, stale = false) { return { rate: Number(cache.rate), updatedAt: cache.createdAt, stale }; }
      async getRate4Remote(from, to) {
        const task = log.begin('fetch', { from, to });
        try {
          const response = await fetchRates(from);
          const rate = response.get(to)?.[from];
          if (!Number.isFinite(Number(rate)) || Number(rate) <= 0) throw new Error(`汇率接口没有返回有效币种对：${from} -> ${to}`);
          task.end('汇率读取成功', { rate });
          return Number(rate);
        } catch (error) { task.fail(error); throw error; }
      }
      async getRate(source, target) {
        return (await this.getQuote(source, target)).rate;
      }
      async getQuote(source, target) {
        const from = source || getContext().currentCountyInfo.currencyCode;
        const to = target || getContext().targetCountyInfo.currencyCode;
        const key = `${from}:${to}`;
        if (from === to) return { rate: 1, updatedAt: Date.now(), stale: false };
        if (this.pendingRequests.has(key)) {
          log.debug('join', '复用进行中的汇率查询', { from, to });
          return this.pendingRequests.get(key);
        }
        const request = (async () => {
          if (!this.memoryCache) {
            this.memoryCache = this.loadRateCache();
            log.debug('cache.load', '汇率缓存已加载', { size: this.memoryCache.caches.size });
          }
          let cache = this.memoryCache.getCache(from, to);
          // Adopt a newer successful result from another tab before checking cooldown.
          try {
            const shared = storage.getObjValue(RateCaches, cacheKey, new RateCaches()).getCache(from, to);
            if (Number(shared?.createdAt) > Number(cache?.createdAt || 0) && Number.isFinite(Number(shared?.rate)) && Number(shared.rate) > 0) {
              cache = shared; this.memoryCache.setCache(cache);
            }
          } catch (_) {}
          const now = Date.now();
          if (!Number.isFinite(Number(cache?.rate)) || Number(cache?.rate) <= 0 || !Number.isFinite(cache?.createdAt) || cache.createdAt > now) cache = null;
          if (!cache || now >= cache.createdAt + getSetting().rateCacheExpired) {
            const state = this.readState()[key];
            const retryAt = Math.max(this.brokenPairs.get(key) || 0, this.refreshAfter.get(key) || 0, state?.retryAt || 0,
              state?.owner !== this.owner ? state?.leaseUntil || 0 : 0);
            if (retryAt > now) {
              if (cache) return this.quote(cache, true);
              throw Object.assign(new Error('该币种对的汇率请求已熔断，冷却后可重试'), { kind: 'cooldown', retryAt });
            }
            this.writeState(key, { owner: this.owner, leaseUntil: now + 30000 });
            log.debug('cache.miss', '汇率缓存缺失或过期', { from, to });
            try {
              const rate = await this.getRate4Remote(from, to);
              cache = { from, to, rate, createdAt: Date.now() };
              this.memoryCache.setCache(cache);
              this.saveRateCache();
              this.brokenPairs.delete(key);
              this.refreshAfter.delete(key);
            } catch (error) {
              if (error.kind === 'aborted') throw error;
              const retryAt = Date.now() + 60000;
              this.refreshAfter.set(key, retryAt);
              this.writeState(key, { owner: this.owner, retryAt });
              if (cache?.rate) {
                log.warn('cache.stale', '远程刷新失败，使用旧汇率缓存', { from, to, updatedAt: cache.createdAt, retryAt, error });
                return this.quote(cache, true);
              }
              this.brokenPairs.set(key, retryAt);
              log.error('breaker', '汇率不可用，停止请求该币种对', { from, to, error });
              throw error;
            } finally {
              if (this.readState()[key]?.leaseUntil) this.writeState(key, null);
            }
          } else log.debug('cache.hit', '命中汇率缓存', { from, to });
          return this.quote(cache);
        })();
        this.pendingRequests.set(key, request);
        try { return await request; }
        finally { if (this.pendingRequests.get(key) === request) this.pendingRequests.delete(key); }
      }
      loadRateCache() {
        const setting = getSetting();
        if (setting.oldVersion !== setting.currVersion) {
          log.debug('cache.invalidate', '版本变化，刷新汇率缓存');
          this.clear();
          return new RateCaches();
        }
        try {
          const cached = storage.getObjValue(RateCaches, cacheKey, new RateCaches());
          return cached?.caches instanceof Map ? cached : new RateCaches();
        } catch (_) { return new RateCaches(); }
      }
      saveRateCache() {
        if (!this.memoryCache) return;
        // Merge other tabs' pairs rather than overwriting their successful refreshes.
        try {
          const shared = storage.getObjValue(RateCaches, cacheKey, new RateCaches());
          for (const [key, cache] of shared.caches || []) {
            if ((this.memoryCache.caches.get(key)?.createdAt || 0) < cache.createdAt) this.memoryCache.caches.set(key, cache);
          }
          storage.setObjValue(cacheKey, this.memoryCache);
        } catch (_) { log.warn('cache.save-failed', '汇率已读取，但缓存无法保存'); }
        log.debug('cache.save', '汇率缓存已保存', { size: this.memoryCache.caches.size });
      }
      clear() {
        this.memoryCache = null;
        storage.deleteValue(cacheKey);
        storage.deleteValue('Storage:RateRequests');
        this.brokenPairs.clear();
        this.refreshAfter.clear();
        log.info('cache.clear', '汇率缓存已清除');
      }
      resetBreaker() { this.brokenPairs.clear(); }
    }
    return new RateManager();
  }

  // ---- conversion/price-processor.js ----
  function createPriceProcessor({ countries, countryMap, getSetting, getContext, getRate, getRateQuote, isCart }) {
    const log = diagnostics.scope('conversion.prices');
    const escapeRegex = value => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const separators = [...new Set(countries.flatMap(country => [country.decimalSep, country.thousandsSep].filter(Boolean)))];
    const numberPattern = new RegExp(`\\d[\\d${separators.map(value => value === ' ' ? '\\s' : escapeRegex(value)).join('')}]*\\d|\\d`, 'g');
    const rules = [...countries].sort((a, b) => b.symbol.length - a.symbol.length ||
      Number(a.fractionDigits === 0) - Number(b.fractionDigits === 0) || a.currencyCode.localeCompare(b.currencyCode));
    const ruleSets = new Map();

    function symbolRange(text, start, end, rule, relaxed) {
      if (rule.symbolPos === 'front') {
        let cursor = start;
        if (relaxed) while (cursor > 0 && /\s/.test(text[cursor - 1])) cursor--;
        const prefix = rule.symbol + (relaxed ? '' : rule.symbolGap);
        const left = cursor - prefix.length;
        if (left < 0 || text.substring(left, cursor).toUpperCase() !== prefix.toUpperCase()) return null;
        return { start: left, end };
      }
      let cursor = end;
      if (relaxed) while (cursor < text.length && /\s/.test(text[cursor])) cursor++;
      const suffix = (relaxed ? '' : rule.symbolGap) + rule.symbol;
      const right = cursor + suffix.length;
      if (right > text.length || text.substring(cursor, right).toUpperCase() !== suffix.toUpperCase()) return null;
      return { start, end: right };
    }
    function validNumber(value, rule) {
      const found = new Set(value.replace(/\d/g, '').split('').filter(Boolean).map(char => /\s/.test(char) ? ' ' : char));
      for (const separator of found) {
        if (separator !== rule.thousandsSep && separator !== rule.decimalSep) return false;
      }
      return !(rule.fractionDigits === 0 && rule.decimalSep && found.has(rule.decimalSep));
    }
    function parseNumber(value, rule) {
      let clean = rule.thousandsSep ? value.split(rule.thousandsSep).join('') : value;
      if (rule.decimalSep && rule.decimalSep !== '.') clean = clean.replace(rule.decimalSep, '.');
      const number = parseFloat(clean);
      return Number.isNaN(number) ? null : number;
    }
    function matchRule(text, number, start, end, rule, matches, fallback) {
      const range = symbolRange(text, start, end, rule, false);
      const value = parseNumber(number, rule);
      const candidate = bounds => ({ index: bounds.start, length: bounds.end - bounds.start,
        value, info: rule, raw: text.substring(bounds.start, bounds.end) });
      if (range && validNumber(number, rule) && value !== null) {
        matches.push(candidate(range));
        return true;
      }
      if (!fallback.candidate) {
        const relaxed = symbolRange(text, start, end, rule, true);
        if (relaxed && value !== null) fallback.candidate = candidate(relaxed);
      }
      return false;
    }
    async function processTextAsync(text, countryCode, targetSymbol, before, sourceCode) {
      if (!/\d/.test(text)) return text;
      const cart = isCart();
      const ruleKey = `${sourceCode}:${countryCode}:${cart}`;
      let ruleSet = ruleSets.get(ruleKey);
      if (!ruleSet) {
        ruleSet = {
          currentRule: countryMap.get(sourceCode),
          otherRules: rules.filter(country => country.code !== sourceCode &&
            (cart || (country.code !== countryCode && country.currencyCode !== countryMap.get(countryCode)?.currencyCode)))
        };
        ruleSets.set(ruleKey, ruleSet);
      }
      const { currentRule, otherRules } = ruleSet;
      const matches = [];
      for (const number of text.matchAll(numberPattern)) {
        const start = number.index;
        const end = start + number[0].length;
        const fallback = { candidate: null };
        let matched = currentRule && currentRule.code !== countryCode &&
          matchRule(text, number[0], start, end, currentRule, matches, fallback);
        if (!matched) {
          for (const rule of otherRules) {
            if (matchRule(text, number[0], start, end, rule, matches, fallback)) { matched = true; break; }
          }
        }
        if (!matched && fallback.candidate) matches.push(fallback.candidate);
      }
      if (!matches.length) return text;
      const currencies = [...new Set(matches.map(match => match.info.currencyCode))];
      const rates = new Map();
      const setting = getContext().setting;
      if (setting.useCustomRate) {
        log.debug('custom-rate', '使用自定义汇率', { rate: setting.customRate });
        currencies.forEach(code => rates.set(code, { rate: setting.customRate }));
      } else {
        await Promise.all(currencies.map(async code => {
          try { rates.set(code, getRateQuote ? await getRateQuote(code) : { rate: await getRate(code) }); }
          catch (error) { log.error('rate-failed', '价格所需汇率不可用', { currency: code, error }); }
        }));
      }
      let result = text;
      let convertedCount = 0;
      for (const match of matches.sort((a, b) => b.index - a.index)) {
        const quote = rates.get(match.info.currencyCode);
        const rate = quote?.rate;
        if (!rate) continue;
        const converted = Number.parseFloat((match.value / rate).toFixed(2));
        const freshness = quote.stale ? t(' · 旧汇率 {date}', { date: new Date(quote.updatedAt).toLocaleString(i18n.locale) }) : '';
        const formatted = before ? `(${targetSymbol}${converted}${freshness})` : `(${converted}${targetSymbol}${freshness})`;
        result = result.substring(0, match.index) + match.raw + formatted + result.substring(match.index + match.length);
        convertedCount++;
      }
      log.debug('converted', '价格文本处理完成', { matched: matches.length, converted: convertedCount, currencies });
      return result;
    }
    return {
      processTextAsync,
      convertContent(text) {
        const setting = getSetting();
        return processTextAsync(text, setting.countyCode, setting.currencySymbol,
          setting.currencySymbolBeforeValue, getContext().currentCountyInfo.code);
      }
    };
  }

  // ---- conversion/index.js ----
  const conversion = (() => {
  const countyObjs = JSON.parse('[{"code":"US","currencyCode":"USD","name":"美国","nameEn":"United States","symbol":"$","decimalSep":".","thousandsSep":",","fractionDigits":2,"symbolPos":"front","symbolGap":""},{"code":"CN","currencyCode":"CNY","name":"中国","nameEn":"China","symbol":"¥","decimalSep":".","thousandsSep":",","fractionDigits":2,"symbolPos":"front","symbolGap":""},{"code":"JP","currencyCode":"JPY","name":"日本","nameEn":"Japan","symbol":"¥","decimalSep":null,"thousandsSep":",","fractionDigits":0,"symbolPos":"front","symbolGap":""},{"code":"DE","currencyCode":"EUR","name":"德国","nameEn":"Germany","symbol":"€","decimalSep":",","thousandsSep":" ","fractionDigits":2,"symbolPos":"end","symbolGap":""},{"code":"RU","currencyCode":"RUB","name":"俄罗斯","nameEn":"Russia","symbol":"руб","decimalSep":",","thousandsSep":".","fractionDigits":2,"symbolPos":"end","symbolGap":" "},{"code":"PL","currencyCode":"PLN","name":"波兰","nameEn":"Poland","symbol":"zł","decimalSep":",","thousandsSep":" ","fractionDigits":2,"symbolPos":"end","symbolGap":" "},{"code":"BR","currencyCode":"BRL","name":"巴西","nameEn":"Brazil","symbol":"R$","decimalSep":",","thousandsSep":".","fractionDigits":2,"symbolPos":"front","symbolGap":""},{"code":"VN","currencyCode":"VND","name":"越南","nameEn":"Vietnam","symbol":"₫","decimalSep":null,"thousandsSep":".","fractionDigits":0,"symbolPos":"end","symbolGap":""},{"code":"KR","currencyCode":"KRW","name":"韩国","nameEn":"South Korea","symbol":"₩","decimalSep":null,"thousandsSep":",","fractionDigits":0,"symbolPos":"front","symbolGap":" "},{"code":"ID","currencyCode":"IDR","name":"印度尼西亚","nameEn":"Indonesia","symbol":"Rp","decimalSep":null,"thousandsSep":" ","fractionDigits":0,"symbolPos":"front","symbolGap":" "},{"code":"TW","currencyCode":"TWD","name":"中国台湾","nameEn":"Taiwan","symbol":"NT$","decimalSep":".","thousandsSep":",","fractionDigits":2,"symbolPos":"front","symbolGap":" "},{"code":"HK","currencyCode":"HKD","name":"中国香港","nameEn":"Hong Kong","symbol":"HK$","decimalSep":".","thousandsSep":",","fractionDigits":2,"symbolPos":"front","symbolGap":" "},{"code":"UA","currencyCode":"UAH","name":"乌克兰","nameEn":"Ukraine","symbol":"₴","decimalSep":",","thousandsSep":" ","fractionDigits":2,"symbolPos":"end","symbolGap":""},{"code":"KZ","currencyCode":"KZT","name":"哈萨克斯坦","nameEn":"Kazakhstan","symbol":"₸","decimalSep":",","thousandsSep":" ","fractionDigits":2,"symbolPos":"end","symbolGap":""},{"code":"GB","currencyCode":"GBP","name":"英国","nameEn":"United Kingdom","symbol":"£","decimalSep":".","thousandsSep":",","fractionDigits":2,"symbolPos":"front","symbolGap":""},{"code":"CH","currencyCode":"CHF","name":"瑞士","nameEn":"Switzerland","symbol":"CHF","decimalSep":".","thousandsSep":" ","fractionDigits":2,"symbolPos":"front","symbolGap":" "},{"code":"NO","currencyCode":"NOK","name":"挪威","nameEn":"Norway","symbol":"kr","decimalSep":",","thousandsSep":".","fractionDigits":2,"symbolPos":"end","symbolGap":" "},{"code":"TH","currencyCode":"THB","name":"泰国","nameEn":"Thailand","symbol":"฿","decimalSep":".","thousandsSep":",","fractionDigits":2,"symbolPos":"front","symbolGap":""},{"code":"PH","currencyCode":"PHP","name":"菲律宾","nameEn":"Philippines","symbol":"₱","decimalSep":".","thousandsSep":",","fractionDigits":2,"symbolPos":"front","symbolGap":""},{"code":"SG","currencyCode":"SGD","name":"新加坡","nameEn":"Singapore","symbol":"S$","decimalSep":".","thousandsSep":",","fractionDigits":2,"symbolPos":"front","symbolGap":""},{"code":"MY","currencyCode":"MYR","name":"马来西亚","nameEn":"Malaysia","symbol":"RM","decimalSep":".","thousandsSep":",","fractionDigits":2,"symbolPos":"front","symbolGap":""},{"code":"MX","currencyCode":"MXN","name":"墨西哥","nameEn":"Mexico","symbol":"Mex$","decimalSep":".","thousandsSep":",","fractionDigits":2,"symbolPos":"front","symbolGap":" "},{"code":"CA","currencyCode":"CAD","name":"加拿大","nameEn":"Canada","symbol":"C$","decimalSep":".","thousandsSep":",","fractionDigits":2,"symbolPos":"front","symbolGap":" "},{"code":"AU","currencyCode":"AUD","name":"澳大利亚","nameEn":"Australia","symbol":"A$","decimalSep":".","thousandsSep":",","fractionDigits":2,"symbolPos":"front","symbolGap":" "},{"code":"NZ","currencyCode":"NZD","name":"新西兰","nameEn":"New Zealand","symbol":"NZ$","decimalSep":".","thousandsSep":",","fractionDigits":2,"symbolPos":"front","symbolGap":" "},{"code":"IN","currencyCode":"INR","name":"印度","nameEn":"India","symbol":"₹","decimalSep":".","thousandsSep":",","fractionDigits":2,"symbolPos":"front","symbolGap":""},{"code":"CL","currencyCode":"CLP","name":"智利","nameEn":"Chile","symbol":"CLP$","decimalSep":null,"thousandsSep":".","fractionDigits":0,"symbolPos":"front","symbolGap":""},{"code":"PE","currencyCode":"PEN","name":"秘鲁","nameEn":"Peru","symbol":"S/.","decimalSep":".","thousandsSep":",","fractionDigits":2,"symbolPos":"front","symbolGap":" "},{"code":"CO","currencyCode":"COP","name":"哥伦比亚","nameEn":"Colombia","symbol":"COL$","decimalSep":",","thousandsSep":".","fractionDigits":2,"symbolPos":"front","symbolGap":" "},{"code":"ZA","currencyCode":"ZAR","name":"南非","nameEn":"South Africa","symbol":"R","decimalSep":".","thousandsSep":" ","fractionDigits":2,"symbolPos":"front","symbolGap":" "},{"code":"SA","currencyCode":"SAR","name":"沙特阿拉伯","nameEn":"Saudi Arabia","symbol":"SR","decimalSep":".","thousandsSep":",","fractionDigits":2,"symbolPos":"end","symbolGap":" "},{"code":"AE","currencyCode":"AED","name":"阿联酋","nameEn":"United Arab Emirates","symbol":"AED","decimalSep":".","thousandsSep":",","fractionDigits":2,"symbolPos":"end","symbolGap":" "},{"code":"IL","currencyCode":"ILS","name":"以色列","nameEn":"Israel","symbol":"₪","decimalSep":".","thousandsSep":",","fractionDigits":2,"symbolPos":"front","symbolGap":""},{"code":"KW","currencyCode":"KWD","name":"科威特","nameEn":"Kuwait","symbol":"KD","decimalSep":".","thousandsSep":",","fractionDigits":2,"symbolPos":"end","symbolGap":" "},{"code":"QA","currencyCode":"QAR","name":"卡塔尔","nameEn":"Qatar","symbol":"QR","decimalSep":".","thousandsSep":",","fractionDigits":2,"symbolPos":"end","symbolGap":" "},{"code":"CR","currencyCode":"CRC","name":"哥斯达黎加","nameEn":"Costa Rica","symbol":"₡","decimalSep":",","thousandsSep":".","fractionDigits":2,"symbolPos":"front","symbolGap":""},{"code":"UY","currencyCode":"UYU","name":"乌拉圭","nameEn":"Uruguay","symbol":"$U","decimalSep":",","thousandsSep":".","fractionDigits":2,"symbolPos":"front","symbolGap":""}]');
  class Jsons {
static toJson(obj) {
      if (obj === null || typeof obj !== "object") {
        return obj;
      }
      if (obj instanceof Map) {
        const json2 = {};
        for (const [key, value] of obj) {
          json2[key] = this.toJson(value);
        }
        return json2;
      }
      if (Array.isArray(obj)) {
        return obj.map((v) => this.toJson(v));
      }
      const json = {};
      const keys = Object.keys(obj);
      for (const key of keys) {
        json[key] = this.toJson(obj[key]);
      }
      return json;
    }
static toString(obj) {
      return JSON.stringify(this.toJson(obj));
    }
static readJson(json, cls) {
      if (!cls) {
        if (typeof json !== "object" || json === null) {
          throw new Error("Invalid JSON input");
        }
        return json;
      }
      const instance = new cls();
      if (instance instanceof Map) {
        return this.handleMap(json, instance);
      }
      for (const key of Reflect.ownKeys(json)) {
        const value = json[key];
        if (value === null || value === void 0) {
          instance[key] = value;
          continue;
        }
        const fieldValue = instance[key];
        if (fieldValue !== null && typeof fieldValue === "object" && !(fieldValue instanceof Array)) {
          if (fieldValue instanceof Map) {
            instance[key] = this.handleMap(value, fieldValue);
          } else if (fieldValue instanceof Object) {
            instance[key] = this.readJson(value, fieldValue.constructor);
          }
        } else if (Array.isArray(fieldValue)) {
          instance[key] = value.map(
            (item) => typeof item === "object" ? this.readJson(item, fieldValue[0]?.constructor) : item
          );
        } else {
          instance[key] = value;
        }
      }
      return instance;
    }
static handleMap(value, mapInstance) {
      const map = new Map();
      if (value && typeof value === "object") {
        for (const key of Object.keys(value)) {
          const mapValue = value[key];
          if (mapValue === null || mapValue === void 0) {
            map.set(key, mapValue);
            continue;
          }
          const existingValue = mapInstance.get(key);
          if (this.isObject(mapValue)) {
            if (existingValue) {
              map.set(key, this.readJson(mapValue, existingValue.constructor));
            } else {
              map.set(key, mapValue);
            }
          } else {
            map.set(key, mapValue);
          }
        }
      }
      return map;
    }
    static isObject(value) {
      return value !== null && typeof value === "object";
    }
static readString(jsonString, cls) {
      const json = JSON.parse(jsonString);
      return this.readJson(json, cls);
    }
  }
  const countyInfos = Jsons.readJson(countyObjs, Array).sort((a, b) => a.name.localeCompare(b.name));
  const countyCode2Info = new Map(countyInfos.map((v) => [v.code, v]));
  function sourceCountryInfo(code) {
    const country = String(code || '').trim().toUpperCase();
    const direct = countyCode2Info.get(country);
    if (direct) return direct;
    const region = REGIONS.find(region => region.ccCandidates.includes(country));
    return region && countyInfos.find(info => info.currencyCode === region.currency);
  }
  const { SettingManager, storage: GmUtils } = createConversionSettings({ Jsons, countyCode2Info });
  class Attrs {
    static STATUS_KEY = "data-spc-status";
  }
  var _GM_cookie = (() => typeof GM_cookie != "undefined" ? GM_cookie : void 0)();
  var _GM_xmlhttpRequest = (() => typeof GM_xmlhttpRequest != "undefined" ? GM_xmlhttpRequest : void 0)();
  var _unsafeWindow = (() => typeof unsafeWindow != "undefined" ? unsafeWindow : void 0)();
  const log = diagnostics.scope('conversion');
  class SpcContext {
    _setting;
    _targetCountyInfo;
    _currentCountyInfo;
    constructor(setting, targetCountyInfo, targetCountyCode) {
      this._setting = setting;
      this._targetCountyInfo = targetCountyInfo;
      this._currentCountyInfo = targetCountyCode;
    }
    static getContext() {
      return _unsafeWindow.spcContext;
    }
    get setting() {
      return this._setting;
    }
    get targetCountyInfo() {
      return this._targetCountyInfo;
    }
    get currentCountyInfo() {
      return this._currentCountyInfo;
    }
  }
  class CookieCountyInfoProvider {
    name() {
      return "cookie";
    }
    match() {
      return true;
    }
    async getCountyCode() {
      return new Promise((resolve, reject) => {
        _GM_cookie.list({ name: "steamCountry" }, (cookies) => {
          if (cookies && cookies.length > 0) {
            const match = cookies[0].value.match(/^[a-zA-Z][a-zA-Z]/);
            if (match) {
              resolve(match[0].toUpperCase());
            }
          }
          reject();
        });
      });
    }
  }
  class Http {
    static get(cls, url, details) {
      if (!details) {
        details = { url };
      }
      details.method = "GET";
      return this.request(cls, details);
    }
    static post(url, cls, details) {
      if (!details) {
        details = { url };
      }
      details.method = "POST";
      return this.request(cls, details);
    }
    static request(cls, details) {
      return gmRequest(details.url, { signal: conversionScope?.signal, ...details }).then(response => {
        if (cls === String) return response.responseText;
        try { return Jsons.readJson(JSON.parse(response.responseText), cls); }
        catch (_) { throw invalidResponse('转换接口返回了无效 JSON'); }
      });
    }
  }
  class StorePageCountyCodeProvider {
    name() {
      return "商店页面";
    }
    match() {
      return window.location.href.includes("store.steampowered.com");
    }
    async getStoreDocument() {
      return document;
    }
    async getCountyCode() {
      const storeDom = await this.getStoreDocument();
      const sessionGlobals = storeDom === document ? _unsafeWindow : {};
      const sessionCountry = readStoreSession(storeDom, sessionGlobals).country;
      if (sessionCountry && /^[A-Z]{2}$/i.test(sessionCountry)) return sessionCountry.toUpperCase();
      try {
        let countyCode = (storeDom === document ? _unsafeWindow.GStoreItemData?.rgNavParams?.__page_default_obj?.countrycode : null);
        if (countyCode) {
          return countyCode;
        }
      } catch (e) {
        log.warn('country.page', '读取商店页面区域代码变量失败', { error: e });
      }
      const dataConfig = storeDom.querySelector("div#application_config")?.getAttribute("data-config");
      if (dataConfig) {
        const countyCode = JSON.parse(dataConfig)?.COUNTRY;
        if (countyCode) {
          return countyCode;
        }
      }
      const scripts = storeDom.querySelectorAll('script');
      for (const script of scripts) {
        const match = script.textContent.match(/"countrycode"\s*:\s*"([A-Z]{2})"/i);
        if (match) return match[1].toUpperCase();
      }
      throw new Error("无法从商店页面获取国家代码");
    }
  }
  class RequestStorePageCountyCodeProvider extends StorePageCountyCodeProvider {
    name() {
      return "请求商店页面";
    }
    match() {
      const href = window.location.href;
      return !href.includes("store.steampowered.com") || href.includes("store.steampowered.com/wishlist");
    }
    async getStoreDocument() {
      const storeHtml = await Http.get(String, "https://store.steampowered.com/");
      const parser = new DOMParser();
      return parser.parseFromString(storeHtml, "text/html");
    }
  }
  class MarketPageCountyCodeProvider {
    name() {
      return "市场页面";
    }
    match() {
      return window.location.href.includes("steamcommunity.com");
    }
    getCountyCode() {
      return new Promise((resolve, reject) => {
        try {
          const code = _unsafeWindow.g_strCountryCode;
          if (code) return resolve(code);
        } catch (err) {
          log.debug('country.market', '读取市场区域失败', { error: err });
        }
        reject();
      });
    }
  }
  class CountyCodeProviderManager {
    static instance = new CountyCodeProviderManager();
    providers;
    constructor() {
      this.providers = [
        new StorePageCountyCodeProvider(),
        new MarketPageCountyCodeProvider(),
        new RequestStorePageCountyCodeProvider(),
        new CookieCountyInfoProvider()
      ];
    }
    async getCountyCode() {
      const task = log.begin('country.resolve');
      for (let provider of this.providers) {
        if (!provider.match()) {
          continue;
        }
        task.debug('provider', '尝试区域来源', { provider: provider.name() });
        try {
          const countyCode = await provider.getCountyCode();
          task.end('区域读取成功', { provider: provider.name(), country: countyCode });
          return countyCode.toUpperCase();
        } catch (e) {
          task.debug('fallback', '尝试下一个区域来源', { provider: provider.name(), error: e });
        }
      }
      const error = new Error("所有获取区域代码策略都获取失败");
      task.fail(error);
      throw error;
    }
  }
  const RateManager = { instance: createRateService({ storage: GmUtils,
    getSetting: () => SettingManager.instance.setting,
    getContext: () => SpcContext.getContext(),
    fetchRates: from => {
      const url = `https://api.augmentedsteam.com/rates/v1?to=${encodeURIComponent(from)}`;
      return Http.get(Map, url, { url, signal: featureScopes.get('runtime')?.signal });
    }
  }) };
  class SpcManager {
    static instance = new SpcManager();
    constructor() {
    }
    setCountyCode(code) {
      SettingManager.instance.setCountyCode(code);
    }
    setCurrencySymbol(symbol) {
      SettingManager.instance.setCurrencySymbol(symbol);
    }
    setCurrencySymbolBeforeValue(isCurrencySymbolBeforeValue) {
      SettingManager.instance.setCurrencySymbolBeforeValue(isCurrencySymbolBeforeValue);
    }
    setRateCacheExpired(expired) {
      SettingManager.instance.setRateCacheExpired(expired);
    }
    resetSetting() {
      SettingManager.instance.reset();
    }
    clearCache() {
      RateManager.instance.clear();
    }
    setUseCustomRate(isUseCustomRate) {
      SettingManager.instance.setUseCustomRate(isUseCustomRate);
    }
    setCustomRate(customRate) {
      SettingManager.instance.setCustomRate(customRate);
    }
  }
  class AbstractConverter {
    selectorCache;
    selectorCacheCartMode;
    combinedSelectorCache;
    getCachedSelectors() {
      const cartMode = isCartPage();
      if (!this.selectorCache || this.selectorCacheCartMode !== cartMode) {
        this.selectorCache = this.getCssSelectors();
        this.selectorCacheCartMode = cartMode;
        this.combinedSelectorCache = this.selectorCache.join(', ');
      }
      return this.selectorCache;
    }
    findSelector(element) {
      for (const selector of this.getCachedSelectors()) if (element.matches(selector)) return selector;
      return null;
    }
match(elementSnap) {
      if (!elementSnap || !elementSnap.element) {
        return false;
      }
      if (elementSnap.element.closest(".sapx-extra-price, #sapx-cart-summary, #sapx-ui-root")) return false;
      const status = elementSnap.element.getAttribute(Attrs.STATUS_KEY);
      if (status && elementSnap.element.textContent.indexOf(status) !== -1) {
        return false;
      }
      const content = elementSnap.textContext;
      if (!content) {
        return false;
      }
      if (content.match(/\d/) === null) {
        return false;
      }
      if (/^[,.\d\s]+$/.test(content)) {
        return false;
      }
      const selector = this.findSelector(elementSnap.element);
      if (!selector) return false;
      elementSnap.selector = selector === true ? '' : selector;
      return true;
    }

afterConvert(elementSnap, result) {
      if (result.converted) {
        elementSnap.element.setAttribute(Attrs.STATUS_KEY, result.convertText);
      }
    }
  }
  const PriceProcessor = createPriceProcessor({ countries: countyInfos, countryMap: countyCode2Info,
    getSetting: () => SettingManager.instance.setting, getContext: () => SpcContext.getContext(),
    getRate: code => RateManager.instance.getRate(code), getRateQuote: code => RateManager.instance.getQuote(code), isCart: isCartPage
  });
  class ElementConverter extends AbstractConverter {
    getCssSelectors() {
      return getConversionSelectors();
    }
    findSelector(element) {
      this.getCachedSelectors();
      return element.matches(this.combinedSelectorCache) || null;
    }
    async convert(elementSnap) {
      await convertPriceTextNodes(elementSnap.element);
      return { converted: true, convertText: elementSnap.element.textContent };
    }
  }
  class TextNodeConverter extends AbstractConverter {
parseFirstChildTextNodeFn = (el) => el.firstChild;
cart = new Map([
[".Panel.Focusable ._18eO4-XadW5jmTpgdATkSz", [(el) => el.childNodes[1]]]
    ]);
wishlist = new Map([
["div.stat.svelte-1epviyc", [this.parseFirstChildTextNodeFn]]
    ]);
targets = new Map([
      [
        ".col.search_price.responsive_secondrow",
        [
(el) => el.firstChild.nextSibling.nextSibling.nextSibling,
          this.parseFirstChildTextNodeFn
        ]
      ],
      ["#header_wallet_balance", [this.parseFirstChildTextNodeFn]],
[".game_purchase_price.price", [this.parseFirstChildTextNodeFn]],
[".home_page_content_title", [this.parseFirstChildTextNodeFn]],
[".game_area_dlc_row > .game_area_dlc_price", [
        (el) => el,
        this.parseFirstChildTextNodeFn
      ]],
      ...this.cart,
      ...this.wishlist
    ]);
    getCssSelectors() {
      return [...this.targets.keys()];
    }
    async convert(elementSnap) {
      const selector = elementSnap.selector;
      const parseNodeFns = this.targets.get(selector) || [];
      if (!parseNodeFns.length) {
        return { converted: false };
      }
      const textNode = this.safeParseNode(selector, elementSnap.element, parseNodeFns);
      if (!textNode) {
        return { converted: false };
      }
      const content = textNode.nodeValue;
      if (!content || content.trim().length === 0) {
        return { converted: false };
      }
      await convertPriceTextNodes(textNode);
      return { converted: true, convertText: textNode.nodeValue };
    }
    safeParseNode(selector, el, fns) {
      for (let fn of fns) {
        try {
          const node = fn(el);
          if (node && node.nodeName === "#text" && node.nodeValue && node.nodeValue.length > 0) {
            return node;
          }
        } catch (e) {
          log.debug('nodes.fallback', '文本节点路径不适用，尝试其他路径', { selector });
        }
      }
      return null;
    }
  }
  class ConverterManager {
    static instance = new ConverterManager();
    converters;
    constructor() {
      this.converters = [
        new ElementConverter(),
        new TextNodeConverter()
      ];
    }
    getSelector() {
      return this.converters.flatMap(exchanger => exchanger.getCssSelectors()).join(', ');
    }
    async convert(elements) {
      if (!elements) {
        return;
      }
      await forEachConcurrent(elements, 8, async element => {
        const elementSnap = {
          element,
          textContext: element.textContent,
          classList: element.classList,
          attributes: element.attributes
        };
        const matched = this.converters.filter(converter => converter.match(elementSnap));
        await Promise.all(matched.map(async converter => {
          try {
            const elementConverted = await converter.convert(elementSnap);
            if (elementConverted) {
              converter.afterConvert(elementSnap, elementConverted);
            }
          } catch (e) {
            log.error('nodes.convert-failed', '价格转换失败', { error: e, element });
          }
        }));
      });
    }
  }
  let conversionScope;
  async function initializeConversion() {
    if (!GM_getValue("sse_convert_enabled", true)) { log.debug('initialize.skip', '价格转换已关闭'); return; }
    const scope = conversionScope = createFeatureScope('conversion');
    RateManager.instance.resetBreaker();
    scope.own(() => {
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      while (walker.nextNode()) {
        const node = walker.currentNode;
        const state = convertedOriginals.get(node);
        if (state && node.nodeValue === state.result) node.nodeValue = state.original;
      }
      document.querySelectorAll('[' + Attrs.STATUS_KEY + ']').forEach(node => node.removeAttribute(Attrs.STATUS_KEY));
    });
    const task = log.begin('initialize', undefined, 'info');
    try {
      // A timeout is not proof that React has adopted the server-rendered text.
      if (!isStorePageReady()) {
        task.debug('hydrate.wait', '等待商店页面接管服务端内容');
        while (scope.active && !isStorePageReady()) {
          if (!await scope.wait(100)) return;
        }
        task.debug('hydrate.ready', '页面已接管服务端内容');
      }
      await initContext();
      if (!scope.active) return;
      await start();
      task.end('价格转换初始化完成');
    }
    catch (error) { task.fail(error); }
  }
  async function start() {
    const context = SpcContext.getContext();
    if (context.setting.disableOnMarket && window.location.href === "https://steamcommunity.com/market/") {
      log.info('start.skip', '已开启市场首页禁用，跳过转换');
      return;
    }
    if (context.currentCountyInfo.code === context.targetCountyInfo.code && !isCartPage()) {
      log.info('start.skip', '当前区域与目标一致，无需转换', { country: context.currentCountyInfo.code });
      return;
    }
    log.info('start.ready', '开始价格转换', { target: context.targetCountyInfo.code });
    await convert();
  }
  async function convert() {
    const exchangerManager = ConverterManager.instance;
    const selector = exchangerManager.getSelector();
    const scope = conversionScope || (conversionScope = createFeatureScope('conversion'));
    const scanner = createDomScanner({ scope, selector, name: 'conversion', initial: false, characterData: true,
      process: nodes => exchangerManager.convert(nodes) });
    scanner.scan();
    await scanner.flush();
    return scanner;
    log.debug('observer.ready', '价格变化监听已启用');
  }
  async function initContext() {
    const setting = SettingManager.instance.setting;
    let targetCountyInfo = countyCode2Info.get(setting.countyCode);
    if (!targetCountyInfo) {
      log.warn('context.target-fallback', '目标区域未知，使用美国', { country: setting.countyCode });
      targetCountyInfo = countyCode2Info.get("US");
    }
    log.debug('context.target', '目标区域已就绪', targetCountyInfo);
    let currCountyCode;
    try {
      currCountyCode = await CountyCodeProviderManager.instance.getCountyCode();
    } catch (error) {
      if (!isCartPage()) throw error;
      currCountyCode = 'US';
      log.warn('context.cart-fallback', '账号地区不可用，按商品币种符号识别', { error });
    }
    if (currCountyCode) {
      log.debug('context.country', '账号区域已就绪', { country: currCountyCode });
    }
    let currCountInfo = sourceCountryInfo(currCountyCode);
    if (!currCountInfo) {
      log.warn('context.source-fallback', '当前区域缺少映射，使用美国', { country: currCountyCode });
      currCountInfo = countyCode2Info.get("US");
    }
    log.debug('context.source', '原币种区域已就绪', currCountInfo);
    _unsafeWindow.SpcManager = SpcManager.instance;
    _unsafeWindow.spcContext = new SpcContext(setting, targetCountyInfo, currCountInfo);
  }


  const convertedNodes = new WeakMap();
  const convertingNodes = new WeakSet();
  const convertedOriginals = new WeakMap();
  async function convertPriceTextNodes(root) {
    const scope = conversionScope;
    function* textNodes() {
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      while (walker.nextNode()) yield walker.currentNode;
    }
    await forEachConcurrent(root.nodeType === 3 ? [root] : textNodes(), 12, async node => {
      if (node.parentElement?.closest('.sapx-extra-price, #sapx-cart-summary, #sapx-ui-root') ||
          convertedNodes.get(node) === node.nodeValue || convertingNodes.has(node)) return;
      const original = node.nodeValue;
      if (!original || !/\d/.test(original)) return;
      convertingNodes.add(node);
      try {
        const result = await PriceProcessor.convertContent(original);
        if (scope?.active !== false && node.isConnected && node.nodeValue === original) {
          convertedNodes.set(node, result);
          if (result !== original) {
            convertedOriginals.set(node, { original, result });
            node.nodeValue = result;
          }
        }
      } finally { convertingNodes.delete(node); }
    });
  }
  return {
    get setting() { return SettingManager.instance.setting; },
    get recoveryMessage() { return SettingManager.instance.recoveryMessage || ''; },
    countries: countyInfos,
    getCountryInfo: sourceCountryInfo,
    getRate: (source, target) => RateManager.instance.getRate(source, target),
    getRateQuote: (source, target) => RateManager.instance.getQuote(source, target),
    save: setting => SettingManager.instance.saveSetting(setting),
    start: initializeConversion
  };

  })();

  // ---- family-library.js ----
  function isValidFamilyCache(value, steamid) {
    return Boolean(value && value.steamid === steamid && /^\d{17}$/.test(steamid) &&
      Number.isFinite(value.updated) && value.updated > 0 && value.apps && typeof value.apps === 'object' && !Array.isArray(value.apps) &&
      Array.isArray(value.members) && value.members.includes(steamid) && value.members.every(id => /^\d{17}$/.test(id)) &&
      Object.entries(value.apps).every(([id, game]) => itemRef('app', id) && game && typeof game.name === 'string' &&
        Array.isArray(game.owners) && game.owners.every(owner => value.members.includes(owner))));
  }

  function createFamilyCacheStore() {
    const key = 'sse_family_cache_v2';
    const legacy = 'sse_family_cache_v1';
    const read = () => {
      const value = GM_getValue(key, null);
      return value?.version === 2 && value.accounts && typeof value.accounts === 'object' && !Array.isArray(value.accounts) ? value.accounts : {};
    };
    const save = (steamid, cache) => {
      if (!isValidFamilyCache(cache, steamid)) throw invalidResponse(t('家庭库缓存账号或结构无效'));
      const accounts = Object.fromEntries(Object.entries({ ...read(), [steamid]: cache })
        .filter(([id, value]) => isValidFamilyCache(value, id)).sort((a, b) => b[1].updated - a[1].updated).slice(0, 8));
      GM_setValue(key, { version: 2, accounts });
    };
    return {
      save,
      load(steamid) {
        if (!/^\d{17}$/.test(steamid)) return null;
        const value = read()[steamid];
        if (isValidFamilyCache(value, steamid)) return value;
        const old = GM_getValue(legacy, null);
        if (!isValidFamilyCache(old, steamid)) return null;
        save(steamid, old);
        GM_deleteValue(legacy);
        return old;
      },
      clear(steamid) {
        if (!/^\d{17}$/.test(steamid)) return;
        const accounts = { ...read() };
        delete accounts[steamid];
        GM_setValue(key, { version: 2, accounts });
        if (GM_getValue(legacy, null)?.steamid === steamid) GM_deleteValue(legacy);
      }
    };
  }

  function initializeFamilyLibrary() {
    const scope = createFeatureScope('family');
    const log = diagnostics.scope('family');
    const cacheStore = createFamilyCacheStore();
    const DAY = 86400000;
    const page = typeof unsafeWindow === 'undefined' ? window : unsafeWindow;
    const onStore = location.hostname === 'store.steampowered.com';
    const enabled = GM_getValue('sse_family_enabled', true);
    log.info('initialize', enabled ? '家庭库标记已启用' : '家庭库标记已关闭');
    let cache = null;
    let scanPromise = null;
    let accountId = '';
    let root = null;
    let dialog = null;
    let releaseDialogFocus;
    let notice = '';
    let resolvedIdentity;
    let refreshTimer;
    let retryAfter = 0;
    const style = document.createElement('style');
    style.textContent = `
      .sse-family-badge{display:inline-block!important;background:#086b68;color:#c4fff4!important;padding:3px 7px;margin:4px;border-radius:3px;font-size:11px;line-height:1.4;white-space:normal;pointer-events:none;text-decoration:none}
      .sse-family-banner{box-sizing:border-box;margin:12px 0;padding:14px;color:#c4fff4;background:linear-gradient(90deg,#145b59,#1b2838);border:1px solid #287c75;border-radius:4px}
      .sse-family-banner a{color:#a4f5e6;margin-left:12px}.sse-family-banner button{margin-left:12px;cursor:pointer}
      #sse-family-dialog{position:fixed;inset:0;z-index:2147483646;background:#000b;display:grid;place-items:center;padding:12px;box-sizing:border-box;color:#c6d4df;font-family:Arial,sans-serif}
      #sse-family-dialog .sse-family-window{box-sizing:border-box;width:min(850px,100%);max-height:90vh;overflow:auto;background:linear-gradient(#1b2838,#171a21);border:1px solid #34465a;border-radius:6px;padding:18px}
      #sse-family-dialog h2{font-size:18px;color:#e5e5e5;margin:0 0 12px}#sse-family-dialog h3{font-size:14px;color:#67c1f5;margin:18px 0 10px}
      #sse-family-dialog button{background:#27465c;color:#c6e7ff;border:0;border-radius:3px;padding:8px 10px;margin:4px;cursor:pointer}#sse-family-dialog button:disabled{opacity:.5;cursor:default}
      #sse-family-dialog .sse-family-status{margin:10px 0;white-space:pre-wrap;font-size:12px;color:#acb2b8}
      #sse-family-dialog table{width:100%;border-collapse:collapse;font-size:12px}#sse-family-dialog td,#sse-family-dialog th{padding:8px;text-align:left;border-bottom:1px solid #34465a;overflow-wrap:anywhere}
      #sse-family-dialog a{color:#67c1f5}#sse-family-dialog .sse-family-recent{background:#164337}
      .sse-family-chart-row{display:grid;grid-template-columns:minmax(70px,140px) minmax(0,1fr) 60px;gap:8px;align-items:center;margin:8px 0;font-size:12px}
      .sse-family-chart-bar{display:flex;height:18px;background:#0f141b;border-radius:3px;overflow:hidden}.sse-family-chart-bar span{display:block;height:100%}
      #sse-family-nav{display:inline-flex;align-items:center;justify-content:center;vertical-align:middle;white-space:nowrap;cursor:pointer;flex-shrink:0}
      #sse-family-nav>svg,#sse-family-nav>span{align-self:center}
      #sse-family-chart-tooltip{position:fixed;z-index:2147483647;max-width:min(360px,calc(100vw - 24px));box-sizing:border-box;padding:10px 12px;border:1px solid #67c1f5;border-radius:4px;background:#101923;color:#c6d4df;box-shadow:0 4px 18px #0008;font:12px/1.6 Arial,sans-serif;white-space:pre-wrap;pointer-events:none}
      #sse-family-dialog .sse-family-scroll{overflow:auto;max-height:350px}#sse-family-dialog input{box-sizing:border-box;padding:8px;background:#0f141b;color:#c6d4df;border:1px solid #34465a;width:100%;margin:8px 0}
    `;
    document.head.appendChild(style);
    scope.own(() => {
      style.remove(); close();
      document.querySelectorAll('.sse-family-badge, .sse-family-banner, #sse-family-nav').forEach(node => node.remove());
      document.querySelectorAll('[data-sse-family-app]').forEach(node => node.removeAttribute('data-sse-family-app'));
    });

    function readIdentity() {
      const session = readStoreSession(document, page);
      return { steamid: session.steamid, token: session.token, language: session.language };
    }
    async function fetchWebApiToken() {
      const raw = await gmGet('https://store.steampowered.com/pointssummary/ajaxgetasyncconfig', { signal: scope.signal });
      let result;
      try { result = JSON.parse(raw); }
      catch (_) { throw invalidResponse(t('Steam 返回了无效的登录凭据数据。')); }
      const token = result?.data?.webapi_token;
      if (Number(result?.success) !== 1 || typeof token !== 'string' || !token) {
        throw new Error(t('无法读取登录凭据，请登录 Steam 商店后刷新页面。'));
      }
      return token;
    }
    const decodeFamilyFields = data => decodeProtobuf(data, t('Steam 返回了无效的家庭库数据。'));
    function protoNumber(value) { return Number(value); }
    function parseMember(data) {
      const member = {};
      for (const entry of decodeFamilyFields(data)) if (entry.wire === 1 && entry.field === 1) member.steamid = entry.value.toString();
      return member;
    }
    function parseFamilyGroup(data) {
      const group = { members: [] };
      for (const entry of decodeFamilyFields(data)) {
        if (entry.wire === 2 && entry.field === 1) group.name = protoString(entry.value);
        else if (entry.wire === 2 && entry.field === 2) group.members.push(parseMember(entry.value));
      }
      return group;
    }
    function parseFamilyResponse(data) {
      const response = {};
      for (const entry of decodeFamilyFields(data)) {
        if (entry.field === 1 && entry.wire === 0) response.family_groupid = entry.value.toString();
        else if (entry.field === 2 && entry.wire === 0) response.is_not_member_of_any_group = Boolean(entry.value);
        else if (entry.field === 8 && entry.wire === 2) response.family_group = parseFamilyGroup(entry.value);
      }
      return response;
    }
    function parseSharedApp(data) {
      const app = { owner_steamids: [] };
      for (const entry of decodeFamilyFields(data)) {
        if (entry.field === 1 && entry.wire === 0) app.appid = protoNumber(entry.value);
        else if (entry.field === 2 && entry.wire === 1) app.owner_steamids.push(entry.value.toString());
        else if (entry.field === 6 && entry.wire === 2) app.name = protoString(entry.value);
        else if (entry.field === 10 && entry.wire === 0) app.exclude_reason = protoNumber(entry.value);
        else if (entry.field === 11 && entry.wire === 0) app.rt_time_acquired = protoNumber(entry.value);
      }
      return app;
    }
    function parseLibraryResponse(data) {
      const response = { apps: [] };
      for (const entry of decodeFamilyFields(data)) if (entry.field === 1 && entry.wire === 2) response.apps.push(parseSharedApp(entry.value));
      return response;
    }
    function encodeBrowserRequest(method, params) {
      const bytes = [];
      if (method === 'GetFamilyGroupForUser') {
        if (params.steamid) appendVarint(bytes, 1, params.steamid);
        appendBool(bytes, 2, params.include_family_group_response);
      } else if (method === 'GetSharedLibraryApps') {
        appendFixed64(bytes, 1, params.family_groupid);
        appendBool(bytes, 2, params.include_own);
        appendBool(bytes, 3, params.include_excluded);
        if (params.language) appendString(bytes, 5, params.language);
        if (params.max_apps) appendVarint(bytes, 6, params.max_apps);
        appendBool(bytes, 7, params.include_non_games);
        if (params.steamid) appendFixed64(bytes, 8, params.steamid);
      } else throw new Error('Unsupported Steam browser API method');
      return new Uint8Array(bytes);
    }
    async function browserApi(method, params) {
      const request = encodeBrowserRequest(method, params);
      const url = new URL('/um/FamilyGroups/' + method + '/', location.href);
      url.searchParams.set('input_protobuf_encoded', encodeBase64(request));
      const { data, headers } = await fetchBinary(url.href, { signal: scope.signal, credentials: 'same-origin', headers: { Accept: 'application/octet-stream' } });
      const result = method === 'GetFamilyGroupForUser' ? parseFamilyResponse(data) : parseLibraryResponse(data);
      if (headers?.get('x-eresult') && Number(headers.get('x-eresult')) !== 1) throw new Error(t('Steam 家庭库接口返回了错误。'));
      return result;
    }
    async function callApi(method, token, params) {
      return token ? api(method, token, params) : browserApi(method.split('/').pop(), params);
    }
    function syncAccount() {
      let identity = {};
      try { identity = readIdentity(); } catch (_) {}
      const id = /^\d{17}$/.test(identity.steamid) ? identity.steamid :
        onStore && identity.token && identity.token === resolvedIdentity?.token ? resolvedIdentity.steamid : '';
      if (!id) notice = t('无法确认当前登录账号，未显示家庭库缓存。请登录后重试。');
      if (id === accountId) return false;
      accountId = id;
      retryAfter = 0;
      try { cache = cacheStore.load(id); }
      catch (error) { cache = null; log.warn('cache.load', '无法读取当前账号的家庭库缓存', { error }); }
      validatedCache = undefined;
      notice = id ? '' : t('无法确认当前登录账号，未显示家庭库缓存。请登录后重试。');
      document.querySelectorAll('.sse-family-banner').forEach(node => node.remove());
      return true;
    }
    let validatedCache;
    let cacheShapeValid = false;
    function validCache() {
      if (validatedCache !== cache) {
        validatedCache = cache;
        cacheShapeValid = isValidFamilyCache(cache, accountId);
      }
      return cacheShapeValid && Boolean(accountId) && cache.steamid === accountId;
    }
    function ownerName(id) { return cache?.names?.[String(id)] || String(id); }
    function gameDescription(game) {
      const owners = game.owners.map(ownerName).join(i18n.listSeparator);
      return t('家庭库贡献者：{owners}{time}', { owners,
        time: game.time ? t('\n记录的最早购入时间：{date}', { date: new Date(game.time * 1000).toLocaleString(i18n.locale) }) : '' });
    }
    async function api(method, token, params) {
      const task = log.begin('api.' + method);
      try {
      const url = new URL('https://api.steampowered.com/' + method + '/v1/');
      url.searchParams.set('access_token', token);
      Object.entries(params).forEach(([key, value]) => url.searchParams.set(key, value));
      const parsed = JSON.parse(await gmGet(url.href, { signal: scope.signal }));
      if (!parsed.response || typeof parsed.response !== 'object') throw invalidResponse(t('Steam 返回了无效的家庭库数据。'));
      task.end('家庭库接口请求完成');
      return parsed.response;
      } catch (error) { task.fail(error); throw error; }
    }
    function refreshNotice() {
      if (!dialog) return;
      const scanning = Boolean(scanPromise);
      const label = scanning ? t('扫描中……') : t('现在扫描家庭库');
      if (dialog.scanButton.textContent !== label) dialog.scanButton.textContent = label;
      const disabled = !onStore || scanning;
      if (dialog.scanButton.disabled !== disabled) dialog.scanButton.disabled = disabled;
      const message = notice || (!onStore ? t('请前往 Steam 商店扫描，本站使用已保存的缓存。') : '');
      if (dialog.notice.textContent !== message) dialog.notice.textContent = message;
    }
    function scan() {
      if (scanPromise) { log.debug('scan.join', '复用当前家庭库扫描'); return scanPromise; }
      const task = log.begin('scan', undefined, 'info');
      scanPromise = (async () => {
        if (!onStore) throw new Error(t('请在已登录的 Steam 商店页面中扫描家庭库。'));
        notice = t('正在读取家庭组……'); refreshNotice();
        const identity = readIdentity();
        let token = identity.token;
        let browserTransport = !token;
        const familyParams = { include_family_group_response: true };
        if (browserTransport && identity.steamid) familyParams.steamid = identity.steamid;
        let family;
        try {
          family = await callApi('IFamilyGroupsService/GetFamilyGroupForUser', token, familyParams);
        } catch (error) {
          if (!browserTransport) throw error;
          log.debug('session.token.fallback', 'Steam 浏览器接口不可用，尝试兼容的 Web API token 接口', { error });
          token = await fetchWebApiToken();
          browserTransport = false;
          family = await callApi('IFamilyGroupsService/GetFamilyGroupForUser', token, { include_family_group_response: true });
        }
        if (!family.family_groupid || !family.family_group) throw new Error(t('当前账号没有可读取的 Steam 家庭组。'));
        const members = family.family_group.members;
        if (!Array.isArray(members) || !members.length || members.some(member => !/^\d{17}$/.test(String(member?.steamid)))) throw invalidResponse(t('家庭成员列表无效，原缓存已保留。'));
        task.debug('members', '家庭成员已读取', { count: members.length });
        // The API identifies the signed-in member even when the SSR page omits its SteamID.
        const self = identity.steamid || String(family.steamid || '');
        if (!/^\d{17}$/.test(self)) throw new Error(t('无法确认当前账号 SteamID，未覆盖已保存的家庭库。'));
        if ((family.steamid && String(family.steamid) !== self) || !members.some(member => String(member.steamid) === self)) throw invalidResponse(t('家庭组账号与当前登录账号不一致，原缓存已保留。'));
        notice = t('正在扫描家庭库游戏……'); refreshNotice();
        const libraryParams = {
          family_groupid: family.family_groupid, include_own: true, include_excluded: false, include_non_games: false
        };
        if (browserTransport) {
          libraryParams.language = identity.language || 'english';
          if (identity.steamid) libraryParams.steamid = identity.steamid;
        }
        const library = await callApi('IFamilyGroupsService/GetSharedLibraryApps', token, libraryParams);
        if (!Array.isArray(library.apps) || library.apps.some(app => !itemRef('app', app?.appid) ||
            !Array.isArray(app.owner_steamids) || app.owner_steamids.some(id => !/^\d{17}$/.test(String(id))))) throw invalidResponse(t('家庭库游戏列表无效，原缓存已保留。'));
        task.debug('library', '共享游戏列表已读取', { count: library.apps.length });
        const names = Object.fromEntries(members.map(member => [String(member.steamid), String(member.steamid)]));
        if (token) try {
          const params = Object.fromEntries(members.map((member, index) => ['steamids[' + index + ']', member.steamid]));
          const players = await api('IPlayerService/GetPlayerLinkDetails', token, params);
          for (const player of players.accounts || []) {
            if (player.public_data?.steamid) names[String(player.public_data.steamid)] = player.public_data.persona_name || String(player.public_data.steamid);
          }
        } catch (error) { notice = t('游戏已读取，部分成员昵称暂时无法获取，将显示 SteamID。'); task.warn('names.fallback', notice, { error }); }
        const apps = {};
        for (const app of library.apps) {
          if (Number(app.exclude_reason || 0) !== 0 || !Number.isSafeInteger(Number(app.appid))) continue;
          apps[app.appid] = { name: app.name || String(app.appid), owners: [...new Set((app.owner_steamids || []).map(String))], time: Number(app.rt_time_acquired) || 0 };
        }
        if (!scope.active) throw new Error(t('扫描期间登录账号已变化，未保存结果。'));
        const current = readIdentity();
        const currentToken = current.token || (!current.steamid && token ? await fetchWebApiToken() : '');
        if (current.steamid ? current.steamid !== self : currentToken !== token) throw new Error(t('扫描期间登录账号已变化，未保存结果。'));
        const next = { steamid: self, familyId: String(family.family_groupid), name: family.family_group.name || '', members: members.map(member => String(member.steamid)), names, apps, updated: Date.now() };
        cacheStore.save(self, next);
        cache = next;
        validatedCache = undefined;
        accountId = self;
        resolvedIdentity = { steamid: self, token };
        retryAfter = 0;
        task.debug('cache.save', '家庭库缓存已保存', { count: Object.keys(apps).length });
        notice = t('扫描完成，已缓存 {count} 个家庭库游戏。', { count: Object.keys(apps).length });
        refreshLibrary();
        updateMarks();
        updateBanner();
        task.end(notice, { games: Object.keys(apps).length, members: members.length });
      })().catch(error => { retryAfter = Date.now() + 3600000; notice = error.message || t('家庭库扫描失败，原缓存已保留。'); task.fail(error); })
        .finally(() => { scanPromise = null; reconcileAccount(); refreshNotice(); scheduleRefresh(); });
      refreshNotice();
      return scanPromise;
    }

    function reconcileAccount() {
      if (syncAccount()) { refreshLibrary(); refreshNotice(); updateMarks(); updateBanner(); }
    }
    function scheduleRefresh() {
      if (refreshTimer) refreshTimer();
      refreshTimer = null;
      if (!scope.active || !enabled || !onStore || !GM_getValue('sse_family_auto', true) || document.hidden || scanPromise) return;
      const due = Math.max(retryAfter, validCache() ? cache.updated + DAY : 0);
      refreshTimer = scope.timeout(() => { refreshTimer = null; refreshIfDue(); }, Math.max(1000, Math.min(2147483647, due - Date.now())));
    }
    function refreshIfDue() {
      if (!scope.active) return;
      reconcileAccount();
      if (enabled && onStore && GM_getValue('sse_family_auto', true) && !document.hidden && !scanPromise && Date.now() >= retryAfter && (!validCache() || Date.now() - cache.updated >= DAY)) scan();
      else scheduleRefresh();
    }

    function action(label, handler) {
      const control = createElement('button', label);
      control.type = 'button';
      control.addEventListener('click', handler);
      return control;
    }
    function open() {
      if (!scope.active) return;
      reconcileAccount();
      log.debug('panel.open', '打开家庭库管理');
      if (root) return;
      root = createElement('div');
      root.id = 'sse-family-dialog';
      root.addEventListener('click', event => { if (event.target === root) close(); });
      document.documentElement.appendChild(root);
      mountDialog();
      releaseDialogFocus = activateModalFocus(dialog.panel, { initialFocus: dialog.scanButton, onClose: close });
    }
    function close() {
      if (root) log.debug('panel.close', '关闭家庭库管理');
      hideChartTooltip(); root?.remove(); root = null; dialog = null;
      releaseDialogFocus?.(); releaseDialogFocus = null;
    }
    let chartTooltip = null;
    let tooltipSize;
    let tooltipContent;
    let tooltipFrame;
    function hideChartTooltip() {
      if (tooltipFrame) cancelAnimationFrame(tooltipFrame);
      tooltipFrame = null; tooltipSize = null; tooltipContent = null;
      chartTooltip?.remove(); chartTooltip = null;
    }
    function showChartTooltip(content, x, y) {
      if (!chartTooltip) {
        chartTooltip = createElement('div'); chartTooltip.id = 'sse-family-chart-tooltip'; chartTooltip.setAttribute('role', 'tooltip');
        document.documentElement.appendChild(chartTooltip);
      }
      if (tooltipContent !== content || !tooltipSize) {
        chartTooltip.textContent = content;
        tooltipContent = content;
        tooltipSize = chartTooltip.getBoundingClientRect();
      }
      if (tooltipFrame) cancelAnimationFrame(tooltipFrame);
      tooltipFrame = requestAnimationFrame(() => {
        tooltipFrame = null;
        if (!chartTooltip || !scope.active) return;
        chartTooltip.style.left = Math.max(12, Math.min(x + 14, window.innerWidth - tooltipSize.width - 12)) + 'px';
        chartTooltip.style.top = Math.max(12, Math.min(y + 14, window.innerHeight - tooltipSize.height - 12)) + 'px';
      });
    }
    function ensureFamilyNav() {
      if (!onStore || !enabled) return;
      const candidates = [...document.querySelectorAll('#wishlist_link, #store_nav_wishlist_link, a[href*="/wishlist"]')].filter(link => {
        if (link.closest('dialog, [popover], #sse-family-dialog, #sapx-ui-root')) return false;
        return link.matches('#wishlist_link, #store_nav_wishlist_link, .u5g6D3cfJ40-') ||
          Boolean(link.closest('#store_nav_area, #store_header, .store_nav, .store_header, [role="navigation"], ._5LVptMyFAZw-'));
      });
      const wishlist = candidates.find(link => link.getClientRects().length > 0) || candidates[0];
      if (!wishlist) return;
      let control = document.getElementById('sse-family-nav');
      if (!control) {
        const template = wishlist.matches('a, button') ? wishlist : wishlist.querySelector('a, button');
        if (!template) return;
        control = template.cloneNode(true);
        control.id = 'sse-family-nav';
        control.removeAttribute('onclick');
        control.removeAttribute('aria-current');
        control.removeAttribute('aria-disabled');
        if (control.tagName === 'A') control.setAttribute('href', '#sse-family-library');
        else control.type = 'button';
        control.querySelectorAll('[id]').forEach(element => element.removeAttribute('id'));
        const nativeCount = control.querySelector('.oWSo9BvK7oY-, .wishlist_count, .count');
        let count = nativeCount;
        if (!count) {
          count = [...control.querySelectorAll('span')].find(element => /^\s*\d+\s*$/.test(element.textContent));
        }
        if (!count) { count = createElement('span'); control.appendChild(count); }
        count.classList.add('sse-family-count');
        const walker = document.createTreeWalker(control, NodeFilter.SHOW_TEXT);
        const labels = [];
        while (walker.nextNode()) {
          const current = walker.currentNode;
          if (current.textContent.trim() && !current.parentElement.closest('svg, .sse-family-count')) labels.push(current);
        }
        labels.forEach((label, index) => { label.textContent = index === 0 ? t('我的家庭库') : ''; });
        if (!labels.length) control.insertBefore(document.createTextNode(t('我的家庭库')), count);
        const icon = control.querySelector('svg');
        if (icon) {
          icon.setAttribute('viewBox', '0 0 24 24');
          icon.removeAttribute('aria-label');
          icon.innerHTML = '<path fill="currentColor" d="M8 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm8-1a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM8 13c-4 0-7 2-7 5v3h14v-3c0-3-3-5-7-5Zm8-1c-1 0-2 .2-3 .6 2.5 1.2 4 3 4 5.4v3h6v-4c0-3-3-5-7-5Z"/>';
        }
        control.setAttribute('aria-label', t('我的家庭库'));
        control.addEventListener('click', event => { event.preventDefault(); open(); });
      }
      // Older store headers float the wishlist container; use its parent for a stable left-hand slot.
      const slot = wishlist.closest('#wishlist_link') || wishlist;
      if (slot.previousElementSibling !== control) slot.before(control);
      const count = validCache() ? String(Object.keys(cache.apps).length) : '0';
      const label = control.querySelector('.sse-family-count');
      if (label.textContent !== count) label.textContent = count;
      control.title = t('查看家庭库贡献统计、最近购入与扫描管理');
    }
    function mountDialog() {
      const panel = createElement('div', undefined, 'sse-family-window');
      panel.lang = i18n.language;
      panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-modal', 'true'); panel.setAttribute('aria-label', t('Steam 家庭库'));
      panel.append(createElement('h2', t('Steam 家庭库')));
      const scanButton = action(t('现在扫描家庭库'), scan);
      panel.append(scanButton, action(t('清空缓存'), () => {
        if (scanPromise) { notice = t('请等待扫描完成后再清空缓存。'); refreshNotice(); return; }
        if (!window.confirm(t('确定清空本脚本保存的家庭库记录？'))) return;
        cacheStore.clear(accountId); cache = null; validatedCache = undefined; notice = t('当前账号的家庭库缓存已清空。');
        retryAfter = Date.now() + 3600000; scheduleRefresh();
        refreshLibrary(); refreshNotice(); updateMarks(); updateBanner();
        log.info('cache.clear', '家庭库缓存已清空');
      }), action(t('关闭'), close));
      const status = createElement('div', undefined, 'sse-family-status');
      const summary = createElement('div');
      const message = createElement('div');
      message.setAttribute('role', 'status');
      status.append(summary, message);
      const chart = createElement('div');
      const library = createElement('div');
      library.append(createElement('h3', t('最近购入的游戏')));
      library.append(createElement('div', t('按接口记录的最早购入时间排序；绿色表示最近 30 天购入且仅一位成员拥有。'), 'sse-family-status'));
      const search = createElement('input'); search.placeholder = t('搜索游戏或贡献者'); search.setAttribute('aria-label', t('搜索家庭库游戏'));
      const scroll = createElement('div', undefined, 'sse-family-scroll');
      const table = createElement('table'); const header = createElement('tr');
      ['游戏名称', '记录的最早购入时间', '贡献者'].forEach(value => header.appendChild(createElement('th', t(value))));
      const head = createElement('thead'); head.appendChild(header); table.appendChild(head);
      const body = createElement('tbody');
      search.addEventListener('input', () => filterGames(search, body));
      table.appendChild(body); scroll.appendChild(table); library.append(search, scroll);
      panel.append(status, chart, library);
      dialog = { panel, scanButton, summary, notice: message, chart, library, search, scroll, body };
      root.appendChild(panel);
      refreshLibrary();
      refreshNotice();
    }

    function filterGames(search, body) {
      const value = search.value.toLocaleLowerCase();
      for (const row of body.rows) row.hidden = !row.textContent.toLocaleLowerCase().includes(value);
    }

    function refreshLibrary() {
      if (!dialog) return;
      const { panel, summary, chart, library, search, scroll, body } = dialog;
      const panelTop = panel.scrollTop;
      const tableTop = scroll.scrollTop;
      const tableLeft = scroll.scrollLeft;
      const cacheValid = Boolean(validCache());
      summary.textContent = cacheValid ? t('{name} · {count} 个游戏 · 上次扫描：{date}', {
        name: cache.name || t('Steam 家庭'), count: Object.keys(cache.apps).length, date: new Date(cache.updated).toLocaleString(i18n.locale)
      }) : t('暂无当前账号的家庭库缓存。');
      library.hidden = !cacheValid;
      hideChartTooltip();
      const statistics = document.createDocumentFragment();
      const gameRows = document.createDocumentFragment();
      if (cacheValid) {
        log.debug('panel.statistics', '渲染家庭库统计', { games: Object.keys(cache.apps).length, members: cache.members.length });
        statistics.append(createElement('h3', t('家庭成员贡献统计')));
        const games = Object.values(cache.apps);
        const totalsById = new Map(cache.members.map(id => [id, 0]));
        const ownershipBands = new Map(cache.members.map(id => [id, Array(cache.members.length).fill(0)]));
        for (const game of games) {
          const band = Math.min(cache.members.length, game.owners.length) - 1;
          if (band < 0) continue;
          for (const owner of game.owners) {
            if (!totalsById.has(owner)) continue;
            totalsById.set(owner, totalsById.get(owner) + 1);
            ownershipBands.get(owner)[band]++;
          }
        }
        const totals = cache.members.map(id => totalsById.get(id));
        const maximum = Math.max(1, ...totals);
        const colors = ['#67c1f5', '#06cfbe', '#a0c85a', '#d7a64c', '#bb83db', '#e18484'];
        cache.members.forEach((id, index) => {
          const row = createElement('div', undefined, 'sse-family-chart-row');
          const bar = createElement('div', undefined, 'sse-family-chart-bar');
          const counts = ownershipBands.get(id);
          counts.forEach((count, group) => {
            const segment = createElement('span'); segment.style.width = count / maximum * 100 + '%'; segment.style.background = colors[group % colors.length];
            const category = group === 0 ? t('单独贡献') : t('{count} 人共同拥有', { count: group + 1 });
            const details = t('{owner}\n{category}：{count} 个游戏\n该成员拥有总数：{total} 个\n占该成员游戏的比例：{percent}%', {
              owner: ownerName(id), category, count, total: totals[index], percent: totals[index] ? (count / totals[index] * 100).toFixed(1) : '0'
            });
            segment.setAttribute('aria-label', details);
            if (count) segment.tabIndex = 0;
            segment.addEventListener('mouseenter', event => showChartTooltip(details, event.clientX, event.clientY));
            segment.addEventListener('mousemove', event => showChartTooltip(details, event.clientX, event.clientY));
            segment.addEventListener('mouseleave', hideChartTooltip);
            segment.addEventListener('focus', () => { const bounds = segment.getBoundingClientRect(); showChartTooltip(details, bounds.left, bounds.bottom); });
            segment.addEventListener('blur', hideChartTooltip);
            bar.appendChild(segment);
          });
          row.append(createElement('span', ownerName(id)), bar, createElement('span', String(totals[index]))); statistics.appendChild(row);
        });
        statistics.append(createElement('div', t('柱条按拥有同一游戏的成员人数分段；悬停查看数量。统计包含当前账号，不代表家庭实际可用的同时游玩份数。'), 'sse-family-status'));
        Object.entries(cache.apps).sort((a, b) => b[1].time - a[1].time).forEach(([id, game]) => {
          const row = createElement('tr');
          if (game.time * 1000 >= Date.now() - 30 * DAY && game.owners.length === 1) row.className = 'sse-family-recent';
          const cell = createElement('td'); const link = createElement('a', game.name); link.href = 'https://store.steampowered.com/app/' + id; link.target = '_blank'; link.rel = 'noopener noreferrer'; cell.appendChild(link);
          row.append(cell, createElement('td', game.time ? new Date(game.time * 1000).toLocaleDateString(i18n.locale) : t('未知')), createElement('td', game.owners.map(ownerName).join(i18n.listSeparator))); gameRows.appendChild(row);
        });
      }
      chart.replaceChildren(statistics);
      body.replaceChildren(gameRows);
      filterGames(search, body);
      scroll.scrollTop = tableTop;
      scroll.scrollLeft = tableLeft;
      panel.scrollTop = panelTop;
    }

    const targets = PAGE_ADAPTERS.family.rows;
    const marked = new Set();
    function appId(element) {
      const value = element.getAttribute('data-ds-appid') || element.getAttribute('data-app-id');
      if (value && /^\d+$/.test(value)) return value;
      const wishlist = element.getAttribute('data-rfd-draggable-id')?.match(/^WishlistItem-(\d+)/);
      if (wishlist) return wishlist[1];
      const href = element.getAttribute('href') || '';
      const match = href.match(/^(?:https?:\/\/(?:store\.steampowered\.com|steamcommunity\.com))?\/app\/(\d+)/);
      return match?.[1] || null;
    }
    function updateMarks(elements) {
      if (!scope.active) return;
      const active = enabled && validCache();
      for (const element of marked) {
        const id = element.getAttribute('data-sse-family-app');
        const game = active ? cache.apps[id] : null;
        if (!element.isConnected || !game || game.owners.includes(cache.steamid) || appId(element) !== id) {
          element.querySelector(':scope > .sse-family-badge')?.remove(); element.removeAttribute('data-sse-family-app');
          marked.delete(element);
        }
      }
      if (!elements) ensureFamilyNav();
      if (!active) return;
      let added = 0;
      (elements || document.querySelectorAll(targets)).forEach(element => {
        if (element.closest('#sse-family-dialog, #sapx-ui-root, #sse-cart-tools, .sse-family-banner, .sse-family-badge')) return;
        const id = appId(element); const game = cache.apps[id];
        if (!game || game.owners.includes(cache.steamid) || element.classList.contains('ds_owned') || element.querySelector('.ds_owned_flag:not(.sse-family-badge)')) return;
        const owner = element.parentElement?.closest(targets);
        if (owner && appId(owner) === id) return;
        element.setAttribute('data-sse-family-app', id);
        marked.add(element);
        let badge = element.querySelector(':scope > .sse-family-badge');
        if (!badge) { badge = createElement('span', t('在家庭库中'), 'sse-family-badge'); element.appendChild(badge); added++; }
        const title = gameDescription(game);
        if (badge.title !== title) badge.title = title;
      });
      if (added) log.debug('marks.render', '家庭库标记已添加', { count: added });
    }
    function updateBanner() {
      if (!enabled || !validCache()) { document.querySelectorAll('.sse-family-banner').forEach(node => node.remove()); return; }
      const detailId = location.pathname.match(/^\/app\/(\d+)/)?.[1];
      const detail = cache.apps[detailId];
      if (onStore && detail) {
        const host = document.querySelector('.queue_and_playtime, #game_area_purchase, .game_area_purchase');
        if (host && !host.querySelector('.sse-family-banner')) {
          const banner = createElement('div', detail.owners.includes(cache.steamid) ? t('您和家庭成员拥有此游戏') : t('您的 Steam 家庭库中已有此游戏'), 'sse-family-banner');
          banner.title = gameDescription(detail);
          banner.appendChild(action(t('查看贡献者（{count}）', { count: detail.owners.length }), () => window.alert(gameDescription(detail))));
          const launch = createElement('a', t('马上开玩')); launch.href = 'steam://launch/' + detailId + '/Dialog'; banner.appendChild(launch);
          host.prepend(banner);
        }
      }
    }
    syncAccount();
    scope.listen(document, 'visibilitychange', refreshIfDue);
    scope.listen(window, 'focus', refreshIfDue);
    if (enabled) {
      createDomScanner({ scope, name: 'family', selector: targets + ',' + PAGE_ADAPTERS.family.anchors, process: nodes => {
        reconcileAccount();
        if (nodes.some(node => node.matches(PAGE_ADAPTERS.family.anchors))) { ensureFamilyNav(); updateBanner(); }
        updateMarks(nodes.filter(node => node.matches(targets)));
      }, attributes: ITEM_ATTRIBUTES, removalSelector: '[data-sse-family-app]',
        removed: nodes => {
          for (const removed of nodes) {
            const candidates = [removed, ...(removed.querySelectorAll?.('[data-sse-family-app]') || [])];
            for (const node of candidates) if (marked.delete(node)) node.removeAttribute('data-sse-family-app');
          }
        } });
      log.debug('observer.ready', '家庭库标记动态监听已启用');
      scope.listen(window, 'hashchange', () => updateMarks());
      ensureFamilyNav();
      updateMarks();
      updateBanner();
      refreshIfDue();
    }
    return { open, dispose: scope.dispose };
  }

  // ---- cart-tools.js ----
  function findWishlistCartButton(row) {
    const nativeButton = row.querySelector('.E4PXslhR-fI- > button:not(.sse-quick-add), button.LrqeL6o22aQ-:not(.sse-quick-add), .purchase_area .btnv6_green_white_innerfade:not(.sse-quick-add), .purchase_area .btn_addtocart:not(.sse-quick-add)');
    if (nativeButton) return nativeButton;
    return Array.from(row.querySelectorAll('a, button')).find(element => {
      if (element.classList?.contains?.('sse-quick-add')) return false;
      const label = [element.getAttribute('aria-label'), element.getAttribute('title'), element.getAttribute('data-tooltip-text'), element.textContent]
        .filter(Boolean).join(' ');
      return /加入购物车|在购物车中|已在购物车|已加入购物车|购物车中|カートに追加|カート内|カートに入っています|カートを表示|add(?:ed)?\s+to\s+cart|in\s+cart|view\s+cart/i.test(label);
    }) || null;
  }

  function isInCartButton(element) {
    if (!element) return false;
    const label = [element.getAttribute('aria-label'), element.getAttribute('title'), element.getAttribute('data-tooltip-text'), element.textContent]
      .filter(Boolean).join(' ');
    return /在购物车中|已在购物车|已加入购物车|购物车中|カート内|カートに入っています|カートを表示|added\s+to\s+cart|in\s+cart|view\s+cart/i.test(label);
  }

  function placeWishlistCartButton(row, control) {
    // Keep React-owned controls in place; hide them only while our replacement is adjacent.
    const nativeButton = findWishlistCartButton(row);
    if (!nativeButton) return false;
    control.classList.add('sse-wishlist-cart');
    nativeButton.classList.add('sse-wishlist-native-cart');
    if (nativeButton.previousElementSibling !== control) nativeButton.before(control);
    return true;
  }

  async function submitCartOptions(options, account, update = () => {}) {
    const entries = options.map(option => ({ option, key: option.packageid ? 'sub/' + option.packageid : 'bundle/' + option.bundleid, state: 'unsent' }));
    let error;
    for (let offset = 0; offset < entries.length; offset += 50) {
      const batch = entries.slice(offset, offset + 50);
      batch.forEach(entry => { entry.state = 'pending'; });
      update(entries);
      try {
        const response = await account('AddItemsToCart', { items: batch.map(({ option }) => ({
          ...(option.packageid ? { packageid: option.packageid } : { bundleid: option.bundleid }), flags: { is_gift: false, is_private: false }
        })) });
        const ids = new Set(Array.isArray(response.line_item_ids) ? response.line_item_ids.map(String) : []);
        const lines = Array.isArray(response.cart?.line_items) ? response.cart.line_items : [];
        for (const entry of batch) {
          const line = lines.find(item => ids.has(String(item.line_item_id)) &&
            (entry.option.packageid ? Number(item.packageid) === Number(entry.option.packageid) : Number(item.bundleid) === Number(entry.option.bundleid)));
          entry.state = !line ? 'unconfirmed' : line.is_valid === false || Number(line.validation_details?.validation_failure || 0) !== 0 ? 'failed' : 'confirmed';
        }
      } catch (failure) {
        error = failure;
        const uncertain = ['timeout', 'network', 'aborted', 'invalid-response'].includes(failure.kind) || (failure.kind === 'http' && failure.status >= 500);
        batch.forEach(entry => { entry.state = uncertain ? 'unconfirmed' : 'failed'; });
      }
      update(entries);
      if (batch.some(entry => entry.state !== 'confirmed')) break;
    }
    return { entries, error };
  }

  async function modifyCartUsage({ items, gift, giftInfo, account, progress = () => {} }) {
    const entries = items.map(item => ({ id: item.line_item_id, private: item.flags?.is_private === true, state: 'unsent' }));
    let error;
    for (const [index, item] of items.entries()) {
      try {
        await account('ModifyLineItem', { line_item_id: item.line_item_id, gift_info: giftInfo,
          flags: { is_gift: gift, is_private: entries[index].private } });
        entries[index].state = 'confirmed';
        progress(index + 1, items.length);
      } catch (failure) {
        entries[index].state = ['timeout', 'network', 'aborted', 'invalid-response'].includes(failure.kind) ? 'unconfirmed' : 'failed';
        error = failure;
        break;
      }
    }
    let privacy = 'unchanged';
    if (entries.some(entry => entry.state !== 'unsent')) {
      try {
        const { cart } = await account('GetCart');
        const current = new Map(cart.line_items.map(item => [item.line_item_id, item]));
        privacy = entries.some(entry => !current.has(entry.id)) ? 'unconfirmed'
          : entries.some(entry => (current.get(entry.id).flags?.is_private === true) !== entry.private) ? 'changed' : 'unchanged';
      } catch (_) { privacy = 'unconfirmed'; }
    }
    return { entries, privacy, error };
  }

  function encodeCartRequest(method, country, payload) {
    const bytes = [];
    if (method === 'GetCart' || method === 'AddItemsToCart') appendString(bytes, 1, country);
    const appendFlags = (target, field, flags) => {
      const encoded = [];
      appendVarint(encoded, 1, Number(flags.is_gift));
      appendVarint(encoded, 2, Number(flags.is_private));
      appendProtoBytes(target, field, encoded);
    };
    if (method === 'AddItemsToCart') {
      for (const item of payload.items) {
        const entry = [];
        if (item.packageid) appendVarint(entry, 1, item.packageid);
        if (item.bundleid) appendVarint(entry, 2, item.bundleid);
        appendFlags(entry, 11, item.flags);
        appendProtoBytes(bytes, 2, entry);
      }
    } else if (method === 'ModifyLineItem') {
      appendVarint(bytes, 1, payload.line_item_id);
      appendString(bytes, 2, country);
      if (payload.gift_info) {
        const gift = payload.gift_info;
        const info = [], message = [];
        appendVarint(info, 1, BigInt.asIntN(32, BigInt(gift.accountid_giftee)));
        for (const [index, key] of ['gifteename', 'message', 'sentiment', 'signature'].entries()) {
          if (gift.gift_message[key]) appendString(message, index + 1, gift.gift_message[key]);
        }
        appendProtoBytes(info, 2, message);
        appendVarint(info, 3, gift.time_scheduled_send);
        appendProtoBytes(bytes, 10, info);
      }
      appendFlags(bytes, 11, payload.flags);
    }
    return Uint8Array.from(bytes);
  }

  function decodeCartResponse(method, data) {
    const message = t('接口返回了无效数据');
    const fields = bytes => decodeProtobuf(bytes, message);
    const first = (entries, field, wire) => entries.find(entry => entry.field === field && entry.wire === wire)?.value;
    const decodeLine = bytes => {
      const entries = fields(bytes);
      const readMessage = field => fields(first(entries, field, 2));
      const valid = first(entries, 8, 0);
      const flags = readMessage(13);
      const formattedAmount = first(readMessage(11), 3, 2);
      return {
        line_item_id: first(entries, 1, 0)?.toString(),
        packageid: Number(first(entries, 3, 0) ?? 0n),
        bundleid: Number(first(entries, 4, 0) ?? 0n),
        is_valid: valid === undefined ? undefined : Boolean(valid),
        validation_details: { validation_failure: Number(first(readMessage(9), 1, 0) ?? 0n) },
        flags: { is_gift: Boolean(first(flags, 1, 0)), is_private: Boolean(first(flags, 2, 0)) },
        price_when_added: formattedAmount && { formatted_amount: protoString(formattedAmount) }
      };
    };
    const entries = fields(data);
    const response = {};
    if (method === 'DeleteCart') return response;
    const adding = method === 'AddItemsToCart';
    const cart = first(entries, adding ? 2 : 1, 2);
    if (cart) response.cart = { line_items: fields(cart).filter(entry => entry.field === 1 && entry.wire === 2).map(entry => decodeLine(entry.value)) };
    if (adding) {
      response.line_item_ids = [];
      for (const entry of entries) {
        if (entry.field !== 1) continue;
        if (entry.wire === 0) response.line_item_ids.push(entry.value.toString());
        if (entry.wire === 2) {
          const packed = protoReader(entry.value, message);
          while (!packed.done) response.line_item_ids.push(packed.varint().toString());
        }
      }
    }
    return response;
  }

  async function requestBrowserCart(method, country, payload, signal) {
    const url = new URL('/um/AccountCart/' + method + '/', location.href);
    const body = encodeCartRequest(method, country, payload);
    const headers = { Accept: 'application/octet-stream' };
    const options = { signal, credentials: 'same-origin', redirect: 'error', headers };
    if (method === 'GetCart') url.searchParams.set('input_protobuf_encoded', encodeBase64(body));
    else {
      options.method = 'POST';
      options.body = body;
      headers['Content-Type'] = 'application/octet-stream';
    }
    const result = await fetchBinary(url.href, options);
    const code = result.headers?.get('x-eresult');
    if (code && code !== '1') throw new Error(t('Steam 拒绝了购物车操作。'));
    if (code !== '1') throw invalidResponse(t('Steam 未确认购物车操作成功'));
    return validateCartResponse({ response: decodeCartResponse(method, result.data) }, method);
  }

  function initializeCartTools() {
    const scope = createFeatureScope('cart');
    const initialHost = location.hostname;
    const log = diagnostics.scope('cart');
    log.info('initialize', '快速加购与购物车管理已启用');
    const page = typeof unsafeWindow === 'undefined' ? window : unsafeWindow;
    const style = document.createElement('style');
    style.textContent = `
      .sse-cart-panel{box-sizing:border-box;width:100%;max-width:100%;min-width:0;flex-shrink:0;align-self:flex-start;margin:16px 0;padding:16px;background:#1b2838;border:1px solid #34465a;border-radius:6px;color:#c6d4df}
      .sse-cart-toolbar{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:10px 0}
      .sse-cart-button,.sse-quick-add{cursor:pointer;border:0;border-radius:3px;padding:7px 10px;background:#27465c;color:#c6e7ff;font-size:12px}
      .sse-cart-button:hover,.sse-quick-add:hover{background:#376782}
      .sse-cart-button:disabled,.sse-quick-add:disabled{opacity:.55;cursor:default}
      .sse-cart-input{box-sizing:border-box;width:100%;min-height:160px;resize:vertical;background:#0f141b;color:#c6d4df;border:1px solid #34465a;border-radius:4px;padding:10px;line-height:1.6}
      .sse-cart-status{white-space:pre-wrap;font-size:12px;color:#67c1f5;margin-top:8px}
      .sse-cart-panel label{font-size:12px}.sse-cart-panel input{accent-color:#67c1f5}
      .sse-quick-add{position:relative;z-index:10;margin:4px;display:inline-block}
      .sse-quick-add.sse-wishlist-cart{position:static;margin:0}
      .sse-wishlist-cart + .sse-wishlist-native-cart{display:none!important}
      .game_purchase_action .sse-native-cart{position:static;margin:0;padding:0;border:0;cursor:pointer;display:inline-block}
      .sse-cart-dialog{position:fixed;inset:0;background:#000b;z-index:2147483646;display:grid;place-items:center;padding:12px}
      .sse-cart-dialog>div{width:min(500px,90vw);max-height:80vh;overflow:auto;background:#1b2838;border:1px solid #34465a;border-radius:6px;padding:18px;color:#c6d4df}
      .sse-cart-dialog h3{color:#e5e5e5;margin-top:0}.sse-cart-dialog .sse-cart-button{display:block;width:100%;margin-top:8px;text-align:left}
    `;
    document.head.appendChild(style);
    const inCartPage = () => initialHost === location.hostname && /^\/cart(?:\/|$)/i.test(location.pathname);
    const nativeReplacements = new Map();
    scope.own(() => {
      for (const [control, native] of nativeReplacements) if (control.isConnected) control.replaceWith(native);
      document.querySelectorAll('.sse-quick-add, #sse-cart-extract, #sse-cart-tools, .sse-cart-dialog, .sse-account-country').forEach(node => node.remove());
      document.querySelectorAll('.sse-wishlist-native-cart').forEach(node => node.classList.remove('sse-wishlist-native-cart'));
      style.remove();
    });
    let contextPromise;
    let busy = false;

    function readContext(doc, globals = {}) {
      const session = readStoreSession(doc, globals);
      return { country: /^[A-Z]{2}$/.test(session.country) ? session.country : '', language: session.language };
    }

    async function context() {
      if (!contextPromise) {
        contextPromise = (async () => {
          let result = readContext(document, page);
          log.debug('session.read', '读取当前页面账号信息', { country: result.country });
          if (!result.country) {
            log.debug('session.fallback', '从购物车页面补充账号信息');
            const html = await gmGet('https://store.steampowered.com/cart/', { signal: scope.signal });
            const remote = new DOMParser().parseFromString(html, 'text/html');
            result.country = readContext(remote).country;
          }
          if (!result.country) throw new Error(t('无法读取账号信息，请先登录 Steam 商店并刷新页面。'));
          return result;
        })().catch(error => { contextPromise = null; log.error('session.failed', '读取账号信息失败', { error }); throw error; });
      }
      return contextPromise;
    }

    async function account(method, payload) {
      const task = log.begin('api.' + method);
      try {
        const current = await context();
        const response = await requestBrowserCart(method, current.country, payload, scope.signal);
        task.end('购物车接口操作完成');
        return response;
      } catch (error) { task.fail(error); throw error; }
    }

    const itemCache = createAsyncCache({ load: async (key, item) => {
        log.debug('item.fetch', '读取商品购买选项', { item: key });
        const current = await context();
        const field = itemField(item);
        const payload = { ids: [{ [field]: item.id }], context: { language: current.language, country_code: current.country, steam_realm: 1 }, data_request: { include_all_purchase_options: true } };
        const signal = scope.signal;
        const response = JSON.parse(await requestQueue.enqueue(() => gmGet('https://api.steampowered.com/IStoreBrowseService/GetItems/v1/?input_json=' + encodeURIComponent(JSON.stringify(payload)), { signal }), { signal }));
        const result = validateStoreItems(response)[0];
        if (!result) throw new Error(t('无法读取商品：') + key);
        log.debug('item.ready', '商品购买选项已读取', { item: key });
        return result;
      } });
    scope.own(() => itemCache.clear());
    async function storeItem(item) {
      return itemCache.get(itemKey(item), item);
    }

    function parseItems(input) {
      const items = [];
      const seen = new Set();
      const invalid = [];
      for (const line of input.split(/\r?\n/)) {
        const value = line.split('#')[0].trim();
        if (!value || /^=+/.test(value)) continue;
        const match = value.match(/^(?:https?:\/\/(?:store\.steampowered\.com|steamdb\.info)\/)?(app|a|sub|s|bundle|b)\/(\d+)(?:\/[^\s]*)?\/?(?:\?[^\s]*)?$/i) || value.match(/^()(\d+)$/);
        if (!match || !Number.isSafeInteger(Number(match[2])) || Number(match[2]) <= 0) { invalid.push(value); continue; }
        const type = { '': 'app', a: 'app', app: 'app', s: 'sub', sub: 'sub', b: 'bundle', bundle: 'bundle' }[match[1].toLowerCase()];
        const key = type + '/' + match[2];
        if (!seen.has(key)) { seen.add(key); items.push({ type, id: Number(match[2]) }); }
      }
      log.debug('import.parse', '商品列表解析完成', { valid: items.length, invalid: invalid.length });
      return { items, invalid };
    }

    function optionsFor(item, data) {
      const options = data.purchase_options?.length ? data.purchase_options : data.best_purchase_option ? [data.best_purchase_option] : [];
      return options.filter(option => (option.packageid || option.bundleid) &&
        (item.type === 'app' || (item.type === 'sub' ? Number(option.packageid) === item.id : Number(option.bundleid) === item.id)));
    }

    function chooseOption(options, title = t('选择购买版本')) {
      if (!scope.active) return Promise.resolve(null);
      log.debug('option.open', '等待选择', { options: options.length });
      return new Promise(resolve => {
        const overlay = document.createElement('div');
        overlay.className = 'sse-cart-dialog';
        const panel = document.createElement('div');
        panel.setAttribute('role', 'dialog');
        panel.setAttribute('aria-modal', 'true');
        panel.setAttribute('aria-label', title);
        const heading = document.createElement('h3');
        heading.textContent = title;
        panel.appendChild(heading);
        let dispose, releaseFocus, closed = false;
        const close = value => {
          if (closed) return;
          closed = true;
          log.debug('option.close', value ? '已选择选项' : '已取消选择');
          overlay.remove(); releaseFocus?.(); if (dispose) scope.release(dispose); resolve(value);
        };
        for (const option of options) panel.appendChild(button((option.purchase_option_name || '') + ' · ' + (option.formatted_final_price || ''), () => close(option)));
        panel.appendChild(button(t('取消'), () => close(null)));
        overlay.appendChild(panel);
        overlay.addEventListener('click', event => { if (event.target === overlay) close(null); });
        dispose = scope.own(() => close(null));
        document.body.appendChild(overlay);
        releaseFocus = activateModalFocus(panel, { initialFocus: panel.querySelector('button'), onClose: () => close(null) });
      });
    }

    async function addOptions(options, update) {
      const result = await submitCartOptions(options, account, update);
      const confirmed = result.entries.filter(entry => entry.state === 'confirmed').length;
      log.info('add.complete', '加购处理结束', { selected: options.length, confirmed });
      if (!update && confirmed !== options.length) throw new Error(t('Steam 未确认全部项目已加入，请先在购物车核对，勿直接重试。'));
      return result;
    }

    function button(label, action) {
      const element = document.createElement('button');
      element.type = 'button';
      element.className = 'sse-cart-button';
      element.textContent = label;
      element.addEventListener('click', async event => {
        event.preventDefault();
        event.stopPropagation();
        if (element.disabled) return;
        element.disabled = true;
        const task = log.begin('action', { action: label });
        try { await action(); task.end('操作回调完成', { action: label }); }
        catch (error) { task.fail(error, { action: label }); window.alert(error.message || String(error)); }
        finally { element.disabled = false; }
      });
      return element;
    }

    let cartPanel = null;
    let cartPanelAnchor = null;
    function findCartPanelAnchor() {
      const desktopSummary = document.querySelector('.NKiRqw1jQHg- .i1XZFikuzME-');
      if (desktopSummary && desktopSummary.getClientRects().length > 0 && desktopSummary.getBoundingClientRect().width > 0) return desktopSummary;
      const mobileSummary = document.querySelector('.UUuDEbOJLCU- .i1XZFikuzME-');
      if (mobileSummary && mobileSummary.getClientRects().length > 0 && mobileSummary.getBoundingClientRect().width > 0) return mobileSummary;
      const candidates = new Set();
      document.querySelectorAll('a[href*="checkout.steampowered.com/checkout"]').forEach(link => {
        let container = link.parentElement;
        while (container && container !== document.body) {
          if (container.querySelector('[role="combobox"]')) {
            candidates.add(container);
            break;
          }
          container = container.parentElement;
        }
      });
      const legacy = document.querySelector('._2DjadWLFH3keW9rGWZKxSk._1G8JdfmCwhonn-pZk-tfwP');
      if (legacy) candidates.add(legacy);
      return [...candidates].find(element => element.getClientRects().length > 0 && element.getBoundingClientRect().width > 0) || [...candidates][0] || null;
    }

    function placeCartPanel(panel, anchor) {
      // Keep the Steam right column intact and place the tool immediately below its price card.
      if (anchor.nextElementSibling !== panel) anchor.after(panel);
      cartPanelAnchor = anchor;
      if (panel.style.width !== '100%') panel.style.width = '100%';
    }

    function mountPanel() {
      if (!inCartPage()) return;
      const anchor = findCartPanelAnchor();
      if (!anchor) return;
      if (cartPanel) {
        placeCartPanel(cartPanel, anchor);
        return;
      }
      const panel = document.createElement('section');
      panel.id = 'sse-cart-tools';
      panel.className = 'sse-cart-panel';
      const title = document.createElement('strong');
      title.textContent = t('购物车工具');
      const toolbar = document.createElement('div');
      toolbar.className = 'sse-cart-toolbar';
      const input = document.createElement('textarea');
      input.className = 'sse-cart-input';
      input.setAttribute('aria-label', t('购物车导入导出列表'));
      input.placeholder = t('一行一条，# 后为备注，输入自动保存。\n支持商店 / SteamDB 链接、AppID、app/730、sub/123、bundle/456。');
      input.value = GM_getValue('fac_cart', '');
      input.addEventListener('input', () => GM_setValue('fac_cart', input.value));
      const status = document.createElement('div');
      status.className = 'sse-cart-status';
      status.setAttribute('role', 'status');
      const save = value => { input.value = value; GM_setValue('fac_cart', value); };
      const checkbox = (label, key) => {
        const wrapper = document.createElement('label');
        const control = document.createElement('input');
        control.type = 'checkbox';
        control.checked = GM_getValue(key, false);
        control.addEventListener('change', () => GM_setValue(key, control.checked));
        wrapper.append(control, document.createTextNode(label));
        return { wrapper, control };
      };
      const importSale = checkbox(t('仅导入打折商品'), 'fac_discount');
      const exportSale = checkbox(t('仅导出打折商品'), 'fac_discount2');
      const run = action => async () => {
        if (busy) return;
        busy = true;
        panel.querySelectorAll('button').forEach(element => { element.disabled = true; });
        status.textContent = t('操作中……');
        try { await action(); }
        catch (error) { log.error('batch.failed', '批量操作失败', { error }); status.textContent = error.message || String(error); }
        finally { busy = false; panel.querySelectorAll('button').forEach(element => { element.disabled = false; }); }
      };
      toolbar.append(button(t('导入'), run(async () => {
        log.info('import.start', '开始导入商品列表');
        const parsed = parseItems(input.value);
        if (!parsed.items.length) throw new Error(t('请输入有效的商品链接或 ID。'));
        const selected = [];
        const results = parsed.invalid.map(value => ({ line: '# ' + value + t('：格式有误') }));
        const labels = {
          unsent: t('读取成功，选入清单；未提交'),
          pending: t('正在提交；尚未确认'),
          confirmed: t('服务端已确认加入'),
          failed: t('提交失败，请核对购物车'),
          unconfirmed: t('提交结果待确认，先核对购物车，勿直接重试')
        };
        const writeResults = entries => {
          const states = new Map((entries || selected.map(option => ({ key: option.packageid ? 'sub/' + option.packageid : 'bundle/' + option.bundleid, state: 'unsent' }))).map(entry => [entry.key, entry.state]));
          save(results.map(result => result.line + (result.key ? '；' + labels[states.get(result.key) || 'unsent'] : '')).join('\n'));
        };
        const seen = new Set();
        for (const [index, item] of parsed.items.entries()) {
          status.textContent = t('读取商品 ') + (index + 1) + '/' + parsed.items.length;
          const key = item.type + '/' + item.id;
          try {
            const data = await storeItem(item);
            const options = optionsFor(item, data);
            const option = options[0];
            if (!option) { log.debug('import.skip', '无可购买项目', { item: key }); results.push({ line: key + ' # ' + t('读取成功，无可购买项目') }); continue; }
            if (importSale.control.checked && !(Number(option.discount_pct) > 0)) { log.debug('import.skip', '跳过未打折商品', { item: key }); results.push({ line: key + ' # ' + t('读取成功，未打折，跳过') }); continue; }
            const purchaseKey = option.packageid ? 'sub/' + option.packageid : 'bundle/' + option.bundleid;
            if (!seen.has(purchaseKey)) { selected.push(option); seen.add(purchaseKey); }
            results.push({ key: purchaseKey, line: purchaseKey + ' # ' + key + ' → ' + (option.purchase_option_name || data.name || '') + ' ' + (option.formatted_final_price || '') +
              (item.type === 'app' ? t('；默认采用接口第一个可购买版本') + ' (1/' + options.length + ')' : '') });
          } catch (error) { log.warn('import.item-failed', '导入项目失败', { item: key, error }); results.push({ line: key + ' # ' + t('读取失败：') + error.message }); }
        }
        writeResults();
        if (!selected.length) { log.info('import.empty', '没有符合条件的商品'); status.textContent = t('没有符合条件的商品。'); return; }
        if (!window.confirm(t('实际购买版本和价格已列在文本框中。AppID 默认采用接口返回的第一个可购买版本；如需其他版本，请取消并改填 sub/ 或 bundle/。确认提交 {count} 项？', { count: selected.length }))) {
          status.textContent = t('已取消提交，读取结果已保留。');
          return;
        }
        const result = await addOptions(selected, writeResults);
        status.textContent = ['confirmed', 'failed', 'unconfirmed', 'unsent'].map(state => labels[state] + ': ' + result.entries.filter(entry => entry.state === state).length).join('\n') +
          '\n' + t('各项目结果已保存在文本框。请刷新购物车核对；工具不会自动重发写请求。');
        if (result.error) status.textContent += '\n' + result.error.message;
        log.info('import.complete', '导入处理结束', { selected: selected.length, confirmed: result.entries.filter(entry => entry.state === 'confirmed').length });
      })), importSale.wrapper);
      toolbar.append(button(t('导出'), run(async () => {
        log.info('export.start', '开始导出购物车');
        const { cart } = await account('GetCart');
        if (!Array.isArray(cart?.line_items)) throw invalidResponse(t('购物车列表无效，无法导出。'));
        const lines = [];
        for (const item of cart?.line_items || []) {
          const target = { type: item.packageid ? 'sub' : 'bundle', id: Number(item.packageid || item.bundleid) };
          if (!target.id) continue;
          let data;
          try { data = await storeItem(target); }
          catch (error) { log.debug('export.fallback', '商品详情不可用，使用购物车价格', { error }); if (exportSale.control.checked) throw error; }
          const option = data ? optionsFor(target, data)[0] : null;
          if (exportSale.control.checked && !(Number(option?.discount_pct) > 0)) continue;
          lines.push(target.type + '/' + target.id + ' # ' + (option?.purchase_option_name || data?.name || '') + ' ' + (item.price_when_added?.formatted_amount || option?.formatted_final_price || ''));
        }
        if (!lines.length) { log.info('export.empty', '没有符合条件的商品'); status.textContent = t('购物车为空或没有符合条件的商品。'); return; }
        const output = '# ' + new Date().toLocaleString(i18n.locale) + '\n' + lines.join('\n');
        if (input.value.trim()) {
          const choice = await chooseOption([
            { purchase_option_name: t('覆盖原有内容'), formatted_final_price: '', mode: 'replace' },
            { purchase_option_name: t('追加到末尾'), formatted_final_price: '', mode: 'append' }
          ], t('导出方式'));
          if (!choice) { log.debug('export.cancel', '已取消导出'); status.textContent = t('已取消。'); return; }
          save(choice.mode === 'append' ? input.value.trimEnd() + '\n' + output : output);
        } else save(output);
        status.textContent = t('导出完成。');
        log.info('export.complete', '导出完成', { count: lines.length });
      })), exportSale.wrapper);
      const edit = gift => run(async () => {
        log.info('modify.start', '开始修改购物车用途', { gift });
        let giftInfo = null;
        if (gift) {
          const value = window.prompt(t('输入接收人的 SteamID 或好友代码；留空暂不指定，取消则停止操作。'));
          if (value === null) { log.debug('modify.cancel', '已取消修改'); status.textContent = t('已取消。'); return; }
          if (value.trim()) {
            if (!/^\d+$/.test(value.trim())) throw new Error(t('接收人 ID 无效。'));
            let id = BigInt(value.trim());
            const base = 76561197960265728n;
            if (id > base) id -= base;
            if (id <= 0n || id > 4294967295n) throw new Error(t('接收人 ID 无效。'));
            const nickname = document.querySelector('#account_pulldown')?.textContent.trim() || '';
            giftInfo = { accountid_giftee: id.toString(), gift_message: { gifteename: id.toString(), message: '', sentiment: '', signature: nickname }, time_scheduled_send: 0 };
          }
        }
        const { cart } = await account('GetCart');
        if (!Array.isArray(cart?.line_items)) throw invalidResponse(t('购物车列表无效，未执行修改。'));
        const items = cart?.line_items || [];
        const result = await modifyCartUsage({ items, gift, giftInfo, account,
          progress: (done, total) => { status.textContent = done + '/' + total; } });
        const count = state => result.entries.filter(entry => entry.state === state).length;
        status.textContent = t('服务端已确认 {confirmed} 项；失败 {failed} 项；待确认 {unconfirmed} 项；未提交 {unsent} 项。', {
          confirmed: count('confirmed'), failed: count('failed'), unconfirmed: count('unconfirmed'), unsent: count('unsent')
        }) + '\n' + (result.privacy === 'unchanged' ? t('已复核：原有私密购买状态未变化。') :
            result.privacy === 'changed' ? t('警告：Steam 返回的私密状态发生变化，请在原生购物车核对。') :
              t('暂未确认私密状态，请在原生购物车核对。'));
        if (result.error) status.textContent += '\n' + t('操作已停止，不会取消私密标记重试：') + result.error.message;
        log.info('modify.complete', '购物车用途修改结束', { count: count('confirmed'), gift, privacy: result.privacy });
      });
      toolbar.append(button(t('转送礼'), edit(true)), button(t('转自用'), edit(false)));
      const bottom = document.createElement('div');
      bottom.className = 'sse-cart-toolbar';
      bottom.append(
        button(t('复制'), async () => { await GM_setClipboard(input.value, 'text'); status.textContent = t('已复制。'); }),
        button(t('清除文本'), () => { if (window.confirm(t('清除文本框和已保存的列表？'))) save(''); }),
        button(t('重新读取'), () => { if (window.confirm(t('重新读取保存的列表？'))) input.value = GM_getValue('fac_cart', ''); }),
        button(t('购物车历史'), () => { location.href = 'https://help.steampowered.com/accountdata/ShoppingCartHistory'; }),
        button(t('刷新购物车'), () => location.reload()),
        button(t('清空购物车'), run(async () => {
          if (!window.confirm(t('确定移除购物车中的所有商品？'))) { status.textContent = t('已取消。'); return; }
          await account('DeleteCart', {});
          log.info('clear.complete', '购物车已清空');
          location.reload();
        }))
      );
      panel.append(title, toolbar, input, bottom, status);
      cartPanel = panel;
      placeCartPanel(panel, anchor);
      log.debug('panel.mount', '购物车工具面板已挂载');
    }

    const quickSelector = PAGE_ADAPTERS.quick.rows;
    function scanQuickButtons(rows = document.querySelectorAll(quickSelector)) {
      if (initialHost === location.hostname && !inCartPage() && document.querySelector(quickSelector) && !document.getElementById('sse-cart-extract')) {
        const host = document.querySelector('.wishlist_header, #search_results, .home_tabs_content, .page_content, main');
        if (host) {
          const extract = button(t('提取当前已加载商品'), () => {
            const keys = new Set();
            document.querySelectorAll(quickSelector).forEach(row => {
              const item = inferItemFromScope(row);
              if (item) keys.add((item.type === 'package' ? 'sub' : item.type) + '/' + item.id);
            });
            if (!keys.size) return;
            if (GM_getValue('fac_cart', '').trim() && !window.confirm(t('用当前商品列表覆盖已保存的文本？'))) return;
            GM_setValue('fac_cart', [...keys].join('\n'));
            log.info('extract.complete', '已提取当前页面商品', { count: keys.size });
            window.alert(t('已保存商品列表，可前往购物车批量导入。'));
          });
          extract.id = 'sse-cart-extract';
          host.prepend(extract);
        }
      }
      let mounted = 0;
      rows.forEach(row => {
        const wishlistRow = row.matches('.wishlist_row, [data-rfd-draggable-id^="WishlistItem-"]');
        const existing = row.querySelector('.sse-quick-add');
        if (existing) {
          if (wishlistRow) {
            const native = findWishlistCartButton(row);
            if (native) {
              const alreadyInCart = isInCartButton(native);
              existing.disabled = alreadyInCart;
              const label = existing.querySelector('span') || existing;
              label.textContent = alreadyInCart ? t('✓ 已在购物车中') : t('＋ 加入购物车');
            }
            placeWishlistCartButton(row, existing);
          }
          return;
        }
        const inferred = inferItemFromScope(row);
        if (!inferred) return;
        const item = { type: inferred.type === 'package' ? 'sub' : inferred.type, id: Number(inferred.id) };
        if (!Number.isSafeInteger(item.id) || item.id <= 0) return;
        const purchaseRow = row.matches('.game_purchase_action');
        const nativeButton = purchaseRow ? row.querySelector('a[href*="addToCart"], a[onclick*="addToCart"], button[onclick*="addToCart"], a[href*="addBundleToCart"], a[onclick*="addBundleToCart"], button[onclick*="addBundleToCart"], a.btn_addtocart, button.btn_addtocart') || findWishlistCartButton(row) : null;
        if (purchaseRow && !nativeButton) return;
        const alreadyInCart = isInCartButton(nativeButton || (wishlistRow ? findWishlistCartButton(row) : null));
        const control = button(alreadyInCart ? t('✓ 已在购物车中') : t('＋ 加入购物车'), async () => {
          const currentItem = inferItemFromScope(row);
          if (!currentItem) return;
          const target = { type: currentItem.type === 'package' ? 'sub' : currentItem.type, id: Number(currentItem.id) };
          const options = optionsFor(target, await storeItem(target));
          if (!options.length) throw new Error(t('未找到可购买版本，可能尚未发行、免费或受地区限制。'));
          const chosen = options.length === 1 ? options[0] : await chooseOption(options);
          if (!chosen) { log.debug('quick-add.cancel', '已取消加购'); return; }
          await addOptions([chosen]);
          const label = control.querySelector('span') || control;
          label.textContent = t('✓ 已提交加购');
          const cartButton = document.getElementById('store_header_cart_btn');
          if (cartButton) cartButton.style.display = '';
        });
        control.classList.add('sse-quick-add');
        control.disabled = alreadyInCart;
        if (nativeButton) {
          control.className = nativeButton.className + ' sse-quick-add sse-native-cart';
          const label = document.createElement('span');
          label.textContent = alreadyInCart ? t('已在购物车中') : t('加入购物车');
          control.replaceChildren(label);
          // Keep purchase IDs available after replacing the native button.
          control.setAttribute(item.type === 'bundle' ? 'data-ds-bundleid' : item.type === 'sub' ? 'data-ds-packageid' : 'data-ds-appid', String(item.id));
          nativeButton.replaceWith(control);
          nativeReplacements.set(control, nativeButton);
        } else if (!wishlistRow || !placeWishlistCartButton(row, control)) {
          row.appendChild(control);
        }
        mounted++;
      });
      if (mounted) log.debug('quick-add.mount', '已挂载快速加购按钮', { count: mounted });
    }
    createDomScanner({ scope, selector: quickSelector + ',' + PAGE_ADAPTERS.cart.anchors, process: nodes => {
      if (nodes.some(node => node.matches(PAGE_ADAPTERS.cart.anchors))) mountPanel();
      scanQuickButtons(nodes.filter(node => node.matches(quickSelector)));
    }, name: 'cart', attributes: ITEM_ATTRIBUTES,
      characterData: '.wishlist_row :is(button, a), [data-rfd-draggable-id^="WishlistItem-"] :is(button, a)',
      removalSelector: '.sse-native-cart',
      removed: nodes => {
        for (const node of nodes) {
          const candidates = [node, ...(node.querySelectorAll?.('.sse-native-cart') || [])];
          for (const control of candidates) {
            const native = nativeReplacements.get(control);
            if (native && !control.isConnected && control.parentNode) {
              control.replaceWith(native);
              nativeReplacements.delete(control);
            } else if (native && !control.isConnected) nativeReplacements.delete(control);
          }
        }
      } });
    log.debug('observer.ready', '购物车动态节点监听已启用');
    let resizePending = false;
    scope.listen(window, 'resize', () => {
      if (resizePending) return;
      resizePending = true;
      scope.timeout(() => { resizePending = false; mountPanel(); }, 150);
    }, { passive: true });
    mountPanel();
    if (GM_getValue('sse_cart_country', false)) context().then(current => {
      const host = document.querySelector('#header_wallet_ctn');
      if (host && !host.querySelector('.sse-account-country')) {
        const label = document.createElement('span');
        label.className = 'sse-account-country';
        label.textContent = ' [' + current.country + ']';
        host.appendChild(label);
      }
    }).catch(error => log.warn('country.failed', '读取账号地区失败', { error }));
  }

  // ---- friend-tools.js ----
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

  // ---- restrictions/database.js ----
  const RESTRICTION_SOURCES = [
    { id: 'github', url: ref => `https://raw.githubusercontent.com/F1NN1ER/getSteamRestrictedGameLIst/${ref}/data/fulllist.json` },
    { id: 'jsdelivr', url: ref => `https://cdn.jsdelivr.net/gh/F1NN1ER/getSteamRestrictedGameLIst@${ref}/data/fulllist.json` },
    { id: 'jsdelivr-fastly', url: ref => `https://fastly.jsdelivr.net/gh/F1NN1ER/getSteamRestrictedGameLIst@${ref}/data/fulllist.json` }
  ];

  async function restrictionRequest(url, { probe = false, timeout = probe ? 6000 : 60000, signal } = {}) {
    const started = Date.now();
    const response = await gmRequest(url, { anonymous: true, probe, timeout, signal });
    return { text: response.responseText, ms: Date.now() - started };
  }

  function parseRestrictionDatabase(text) {
    const rows = JSON.parse(text);
    if (!Array.isArray(rows) || !rows.length) throw new Error('受限数据库为空或格式错误');
    const result = new Map();
    for (const row of rows) {
      if (!Number.isSafeInteger(row?.appid) || row.appid <= 0 ||
          !Number.isInteger(row.status) || row.status < 0 || row.status > 3 || result.has(row.appid)) {
        throw new Error('受限数据库存在无效记录');
      }
      result.set(row.appid, row.status);
    }
    return result;
  }

  function createRestrictionDatabase({ read, write, request = restrictionRequest, now = () => Date.now(), sources = RESTRICTION_SOURCES, signal }) {
    const log = diagnostics.scope('restrictions.database');
    const key = 'sse_restrictions_database_v1';
    const ttl = 24 * 60 * 60 * 1000;
    let pending;
    let memory;
    let hydrated = false;
    let updated = 0;
    let retryAt = 0;
    const listeners = new Set();

    async function load() {
      if (signal?.aborted) return memory;
      if (!hydrated) {
        hydrated = true;
        let cached;
        try {
          cached = read(key);
          if (cached?.version === 1 && Array.isArray(cached.rows)) {
            memory = parseRestrictionDatabase(JSON.stringify(cached.rows.map(([appid, status]) => ({ appid, status }))));
            updated = Number.isFinite(cached.updated) && cached.updated <= now() ? cached.updated : 0;
          }
        } catch (error) { log.warn('cache.invalid', '受限数据库缓存不可用', { error }); memory = undefined; }
      }
      if (memory && now() - updated < ttl) return memory;
      if (now() < retryAt) return memory;
      if (!pending) pending = refresh().finally(() => { pending = null; });
      // Keep titles usable while an expired database is refreshed in the background.
      return memory || pending;
    }

    async function refresh() {
        // Pin mirrors to the latest commit so CDN branch-cache latency cannot select older data.
        let ref = 'main';
        try {
          const response = await request('https://api.github.com/repos/F1NN1ER/getSteamRestrictedGameLIst/commits?path=data/fulllist.json&per_page=1', { timeout: 8000, signal });
          const commits = JSON.parse(response.text);
          if (/^[a-f0-9]{40}$/.test(commits?.[0]?.sha || '')) ref = commits[0].sha;
        } catch (error) { log.debug('revision.fallback', '无法确认最新提交，使用主分支', { error }); }
        if (signal?.aborted) return memory;
        const task = log.begin('refresh', { revision: ref }, 'info');
        const measured = await Promise.all(sources.map(async source => {
          const url = source.url(ref);
          try {
            const probe = await request(url, { probe: true, signal });
            log.debug('source.probe', '数据源测速完成', { source: source.id, ms: probe.ms });
            return { source, url, ms: probe.ms };
          } catch (error) {
            log.debug('source.unavailable', '数据源测速失败', { source: source.id, error });
            return { source, url, ms: Infinity };
          }
        }));
        measured.sort((a, b) => a.ms - b.ms);
        for (const candidate of measured) {
          try {
            if (signal?.aborted) { task.end('数据库刷新已取消'); return memory; }
            task.debug('download', '下载受限数据库', { source: candidate.source.id, probeMs: candidate.ms });
            const response = await request(candidate.url, { signal });
            if (signal?.aborted) { task.end('数据库刷新已取消'); return memory; }
            const data = parseRestrictionDatabase(response.text);
            memory = data;
            updated = now();
            retryAt = 0;
            // One fixed storage key replaces the whole snapshot, including removed AppIDs.
            try { write(key, { version: 1, updated, source: candidate.source.id, revision: ref, rows: [...data] }); }
            catch (error) { task.warn('cache.write', '数据库已加载，但无法保存本地缓存', { error }); }
            task.end('受限数据库已更新', { source: candidate.source.id, count: data.size, downloadMs: response.ms });
            for (const listener of listeners) {
              try { listener(); } catch (error) { log.warn('refresh.notify', '数据库更新通知失败', { error }); }
            }
            return data;
          } catch (error) { task.warn('download.failed', '数据源失败，尝试下一个来源', { source: candidate.source.id, error }); }
        }
        task.fail(new Error('所有受限数据库来源均不可用'));
        if (memory) log.warn('cache.stale', '暂用上次成功下载的数据库');
        retryAt = now() + 15 * 60 * 1000;
        return memory;
    }
    return { load, subscribe: listener => { listeners.add(listener); return () => listeners.delete(listener); } };
  }

  // ---- restrictions/steam.js ----
  function parseSteamRestriction(doc, appid) {
    // Age checks, redirects, regional error pages and partial responses are not proof of normality.
    const canonical = doc.querySelector('link[rel="canonical"]')?.getAttribute('href') ||
      doc.querySelector('meta[property="og:url"]')?.getAttribute('content');
    if (canonical && !new RegExp(`/app/${appid}(?:/|$|\\?)`).test(canonical)) return null;
    if (!doc.querySelector('#appHubAppName') || !doc.querySelector('#game_area_features, .game_area_details_specs')) return null;
    const limited = doc.querySelectorAll('.game_area_details_specs_ctn.learning_about');
    for (const element of limited) {
      const label = element.querySelector('.label')?.textContent || element.textContent;
      if (/Profile Features Limited|个人资料功能受限|個人檔案功能受限|个人资料受限/i.test(label)) return 2;
    }
    if (limited.length) return 1;
    return 0;
  }

  function createSteamRestrictionLookup({ read, write, signal, request = url => gmGet(url, { signal }), parse = (html, id) =>
    parseSteamRestriction(new DOMParser().parseFromString(html, 'text/html'), id), now = () => Date.now(),
    wait = ms => new Promise(resolve => setTimeout(resolve, ms)), cacheTtl = 7 * 86400000 }) {
    const log = diagnostics.scope('restrictions.steam');
    const key = 'sse_restrictions_steam_v1';
    const controlKey = 'sse_restrictions_steam_requests_v1';
    const queue = new RequestQueue(1);
    const pending = new Map();
    const attempted = new Map();
    let cache;
    try { cache = read(key); } catch (_) {}
    if (!cache || typeof cache !== 'object' || Array.isArray(cache)) cache = {};
    let control = {};
    const ttl = Number.isFinite(cacheTtl) && cacheTtl >= 86400000 && cacheTtl <= 365 * 86400000 ? cacheTtl : 7 * 86400000;
    const fresh = saved => [0, 1, 2].includes(saved?.status) && Number.isFinite(saved.updated) && now() >= saved.updated && now() - saved.updated < ttl;
    function readControl() {
      try { control = { ...control, ...read(controlKey) }; } catch (_) {}
      return control;
    }
    function saveControl(value) {
      control = value;
      try { write(controlKey, control); } catch (error) { log.warn('throttle.save', '请求限速状态保存失败', { error }); }
    }
    function failed(blocked = false) {
      const failures = (Number(readControl().failures) || 0) + 1;
      const delay = blocked || failures >= 3 ? Math.min(60, 15 * Math.pow(2, Math.min(failures - 1, 2))) * 60 * 1000 : 0;
      saveControl({ ...control, failures, cooldownUntil: now() + delay });
      if (delay) log.warn('throttle.cooldown', 'Steam 补查暂停，等待冷却', { failures, retryAt: control.cooldownUntil });
    }
    async function lookup(appid) {
      if (!Number.isSafeInteger(appid) || appid <= 0) return null;
      // Merge other tabs' successful lookups; expired/legacy entries must be rechecked.
      try { cache = { ...cache, ...read(key) }; } catch (_) {}
      const saved = cache[appid];
      if (fresh(saved)) return saved.status;
      if (pending.has(appid)) return pending.get(appid);
      const attempt = attempted.get(appid);
      if (attempt && now() < attempt.retryAt) return null;
      const run = async () => {
        if (signal?.aborted) return null;
        try { cache = { ...cache, ...read(key) }; } catch (_) {}
        if (fresh(cache[appid])) return cache[appid].status;
        if (now() < (readControl().cooldownUntil || 0)) return null;
        const delay = Math.max(0, (control.nextAt || 0) - now());
        if (delay) await wait(delay);
        if (signal?.aborted) return null;
        if (now() < (readControl().cooldownUntil || 0)) return null;
        saveControl({ ...control, nextAt: now() + 4000 });
        const task = log.begin('lookup', { appid });
        try {
          const html = await request(`https://store.steampowered.com/app/${appid}/?l=english`);
          const status = parse(html, appid);
          if (![0, 1, 2].includes(status)) {
            task.cancel('Steam 页面无法确认状态', { appid });
            attempted.set(appid, { retryAt: now() + 15 * 60 * 1000 });
            failed();
            return null;
          }
          try { cache = { ...cache, ...read(key) }; } catch (_) {}
          cache[appid] = { status, updated: now() };
          try { write(key, cache); } catch (error) { task.warn('cache.write', 'Steam 状态缓存保存失败', { error }); }
          saveControl({ ...control, failures: 0, cooldownUntil: 0 });
          attempted.delete(appid);
          task.end('Steam 状态读取完成', { appid, status });
          return status;
        } catch (error) {
          if (signal?.aborted) { task.cancel('页面已离开'); return null; }
          task.fail(error);
          failed([403, 429].includes(error?.status) || /HTTP (403|429)\b/.test(error?.message || ''));
          attempted.set(appid, { retryAt: now() + 15 * 60 * 1000 });
          return null;
        }
      };
      // Coordinate same-origin tabs where Web Locks are available.
      const promise = queue.enqueue(() => typeof navigator !== 'undefined' && navigator.locks?.request
        ? navigator.locks.request('sse-steam-restriction-lookup', { ...(signal ? { signal } : {}) }, run) : run(), { signal })
        .finally(() => pending.delete(appid));
      pending.set(appid, promise);
      return promise;
    }
    return { lookup, getCacheInfo(appid) {
      const value = cache[appid];
      return fresh(value) ? { updatedAt: value.updated, expiresAt: value.updated + ttl } : null;
    } };
  }

  // ---- restrictions/index.js ----
  const RESTRICTION_LABELS = Object.freeze({
    0: { text: t('非受限'), className: 'normal' },
    1: { text: t('Steam 正在了解'), className: 'learning' },
    2: { text: t('受限'), className: 'restricted' },
    3: { text: t('无效'), className: 'invalid' }
  });

  function createRestrictionResolver(database, steam, now = () => Date.now()) {
    const pending = new Map();
    const retryAt = new Map();
    database.subscribe?.(() => { pending.clear(); retryAt.clear(); });
    return appid => {
      if (!Number.isSafeInteger(appid) || appid <= 0) return Promise.resolve(null);
      if (retryAt.has(appid) && now() >= retryAt.get(appid)) { pending.delete(appid); retryAt.delete(appid); }
      if (!pending.has(appid)) pending.set(appid, (async () => {
        const data = await database.load();
        const status = data?.get(appid);
        if ([0, 1, 2].includes(status)) return { status, source: 'database' };
        const live = await steam.lookup(appid);
        if ([0, 1, 2].includes(live)) {
          const info = steam.getCacheInfo?.(appid);
          const expiresAt = info?.expiresAt || now() + 7 * 86400000;
          retryAt.set(appid, expiresAt);
          return { status: live, source: 'steam', ...info, expiresAt };
        }
        retryAt.set(appid, now() + 15 * 60 * 1000);
        diagnostics.scope('restrictions').debug('resolve.unconfirmed', 'Steam 未能确认游戏状态，稍后重试', { appid, databaseStatus: status });
        return status === 3 ? { status: 3, source: 'database' } : null;
      })().catch(error => {
        retryAt.set(appid, now() + 15 * 60 * 1000);
        diagnostics.scope('restrictions').error('resolve.failed', '游戏受限状态查询失败', { appid, error });
        return null;
      }));
      return pending.get(appid);
    };
  }

  function restrictionAppId(title, path = location.pathname) {
    if (title.matches('#appHubAppName')) return Number(path.match(/^\/app\/(\d+)/)?.[1]) || null;
    const row = title.closest('[data-rfd-draggable-id^="WishlistItem-"], [data-ds-appid], [data-app-id], .search_result_row, .tab_item, .wishlist_row, .gameListRow, .recommendation_link');
    if (row) {
      const id = row.getAttribute('data-rfd-draggable-id')?.match(/^WishlistItem-(\d+)-/)?.[1] ||
        row.getAttribute('data-ds-appid') || row.getAttribute('data-app-id');
      if (/^\d+$/.test(id || '')) return Number(id);
      // A multi-app capsule or package must not inherit the current detail page's AppID.
      if (id) return null;
      const href = row.getAttribute('href') || row.querySelector('a[href*="/app/"]')?.getAttribute('href');
      const found = href?.match(/\/app\/(\d+)(?:\/|$|\?)/);
      if (found) return Number(found[1]);
    }
    const link = title.closest('a[href*="/app/"]');
    if (link) return Number(link.getAttribute('href')?.match(/\/app\/(\d+)(?:\/|$|\?)/)?.[1]) || null;
    // These homepage titles sit beside, rather than inside, their app link.
    const card = title.closest('.community_recommendation_app, .home_content.single');
    const appLink = card?.querySelector('a[href*="/app/"]');
    const id = appLink?.getAttribute('data-ds-appid');
    if (id) return /^\d+$/.test(id) ? Number(id) : null;
    return Number(appLink?.getAttribute('href')?.match(/\/app\/(\d+)(?:\/|$|\?)/)?.[1]) || null;
  }

  function isRestrictionWishlistTitle(link) {
    if (link.querySelector('img, [class*="price" i], [class*="discount" i], .sse-extra-price, .sse-cart-button')) return false;
    if (link.closest('[class*="price" i], [class*="discount" i], .game_purchase_action')) return false;
    // New wishlist purchase links also point to /app/, but contain prices rather than a title.
    const text = link.textContent.trim();
    return Boolean(text) && !/(?:[$€£¥₹₽₩₺₴₫฿]|\b(?:USD|EUR|CNY|RMB|HKD|TWD|JPY|KRW)\b|[-−]\s*\d+\s*%)/i.test(text);
  }

  function prepareRestrictionWishlistTitle(title) {
    if (!title.closest('.wishlist_row, [data-rfd-draggable-id^="WishlistItem-"]')) return;
    let text = title.querySelector('.sse-restriction-title-text');
    if (!text) {
      text = createElement('span', '', 'sse-restriction-title-text');
      // Keep the original nodes and link handlers while giving only the name an ellipsis.
      for (const child of [...title.childNodes]) {
        if (child.nodeType === 1 && child.matches('.sse-restriction-badge')) continue;
        text.appendChild(child);
      }
      title.prepend(text);
    }
    title.classList.add('sse-restriction-wishlist-title');
  }

  function initializeRestrictionBadges() {
    const log = diagnostics.scope('restrictions');
    if (!/^(store\.steampowered\.com|steamcommunity\.com)$/.test(location.hostname) ||
        !GM_getValue('sse_restrictions_enabled', true)) return;
    const scope = createFeatureScope('restrictions');
    const read = key => GM_getValue(key, null);
    const write = (key, value) => GM_setValue(key, value);
    const database = createRestrictionDatabase({ read, write, signal: scope.signal });
    const days = Number(GM_getValue('sse_restrictions_steam_days', 7));
    const resolve = createRestrictionResolver(database, createSteamRestrictionLookup({ read, write, signal: scope.signal, cacheTtl: days * 86400000 }));
    const style = createElement('style');
    style.textContent = `
      .sse-restriction-badge{display:inline-block!important;vertical-align:middle;margin-left:6px;padding:2px 5px;border-radius:2px;font:600 11px/1.4 Arial,sans-serif;white-space:nowrap;text-decoration:none!important;letter-spacing:normal;text-shadow:none;pointer-events:none}
      .sse-restriction-normal{background:#237447;color:#e4ffed!important}
      .sse-restriction-learning{background:#e6b642;color:#302407!important}
      .sse-restriction-restricted{background:#ac3038;color:#fff0f1!important}
      .sse-restriction-invalid{background:#505965;color:#f0f2f5!important}
      .sse-restriction-wishlist-title{display:flex!important;align-items:center;min-width:0;max-width:100%;overflow:hidden;text-overflow:clip!important}
      .sse-restriction-wishlist-title>.sse-restriction-title-text{flex:0 1 auto;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
      .sse-restriction-wishlist-title>.sse-restriction-badge{flex:0 0 auto}
    `;
    document.head.appendChild(style);
    scope.own(() => {
      revision++;
      style.remove();
      document.querySelectorAll('.sse-restriction-badge').forEach(node => node.remove());
      document.querySelectorAll('.sse-restriction-title-text').forEach(node => node.replaceWith(...node.childNodes));
      document.querySelectorAll('.sse-restriction-wishlist-title').forEach(node => node.classList.remove('sse-restriction-wishlist-title'));
    });
    const selector = PAGE_ADAPTERS.restrictions.titles;
    let states = new WeakMap();
    let revision = 0;
    const trackedTitles = new Set();
    async function enhance(title) {
      if (title.closest('#sapx-ui-root, #sse-family-dialog, #sse-cart-tools') || !title.textContent.trim()) return;
      // Wishlist app links include artwork and purchase links as well as the game name.
      if (title.matches('[data-rfd-draggable-id^="WishlistItem-"] a') && !isRestrictionWishlistTitle(title)) {
        title.querySelectorAll('.sse-restriction-badge').forEach(badge => badge.remove());
        states.delete(title);
        return;
      }
      // Select the innermost title when the carousel wraps its name in another div.
      if (title.matches('.store_main_capsule .app_name') && title.querySelector('div')) return;
      const appid = restrictionAppId(title);
      trackedTitles.add(title);
      const previous = states.get(title);
      if (!appid) {
        title.querySelectorAll('.sse-restriction-badge').forEach(badge => badge.remove());
        states.delete(title);
        return;
      }
      if (previous?.appid === appid && (previous.pending ||
          (previous.retryAt ? Date.now() < previous.retryAt : title.querySelector('.sse-restriction-badge')))) return;
      title.querySelectorAll('.sse-restriction-badge').forEach(badge => badge.remove());
      const state = { appid, pending: true };
      const startedRevision = revision;
      states.set(title, state);
      const result = await resolve(appid);
      if (!scope.active || !title.isConnected || revision !== startedRevision || states.get(title) !== state || restrictionAppId(title) !== appid) return;
      state.pending = false;
      if (!result || result.status === 3) state.retryAt = Date.now() + 15 * 60 * 1000;
      else if (result.source === 'steam') state.retryAt = result.expiresAt;
      if (!result) return;
      const label = RESTRICTION_LABELS[result.status];
      const badge = createElement('span', label.text, `sse-restriction-badge sse-restriction-${label.className}`);
      badge.setAttribute('data-sse-restriction-appid', String(appid));
      badge.title = `${label.text} · ${result.source === 'steam' ? t('Steam 商店补查缓存') + (result.updatedAt ? t('，更新于 {date}', { date: new Date(result.updatedAt).toLocaleString(i18n.locale) }) : '') : t('受限游戏数据库')} · AppID ${appid}`;
      const existing = title.querySelector('.sse-restriction-badge');
      if (existing) existing.remove();
      prepareRestrictionWishlistTitle(title);
      title.appendChild(badge);
      log.debug('badge.render', '游戏受限状态已显示', { appid, ...result });
    }
    const scanner = createDomScanner({ scope, selector, name: 'restrictions', attributes: ITEM_ATTRIBUTES, initial: false, process: titles => {
      log.debug('scan', '扫描游戏标题', { count: titles.length });
      titles.forEach(title => { enhance(title).catch(error => log.error('badge.failed', '游戏受限标记失败', { error })); });
    }, removed: nodes => {
      for (const node of nodes) {
        if (!node.isConnected && node.matches?.(selector)) { trackedTitles.delete(node); states.delete(node); }
        node.querySelectorAll?.(selector).forEach(title => {
          if (!title.isConnected) { trackedTitles.delete(title); states.delete(title); }
        });
      }
    } });
    const scan = () => scanner.scan();
    const unsubscribe = database.subscribe?.(() => {
      revision++;
      states = new WeakMap();
      scan();
    });
    if (unsubscribe) scope.own(unsubscribe);
    // Recheck on long-lived tabs and when returning from a suspended/background tab.
    const refresh = () => {
      database.load().catch(error => log.warn('refresh.failed', '数据库刷新失败', { error }));
      for (const title of trackedTitles) {
        if (!title.isConnected) { trackedTitles.delete(title); continue; }
        const state = states.get(title);
        if (state?.retryAt && Date.now() >= state.retryAt) enhance(title).catch(error => log.debug('retry.failed', '标签重试失败', { error }));
      }
    };
    scope.own(() => trackedTitles.clear());
    scope.interval(() => { if (!document.hidden) refresh(); }, 60 * 1000);
    scope.listen(window, 'pageshow', () => { refresh(); scan(); });
    scope.listen(document, 'visibilitychange', () => { if (!document.hidden) { refresh(); scan(); } });
    log.info('initialize', '游戏受限状态标记已启用');
    scan();
  }

  // ---- wishlist-sale.js ----
  function wishlistSaleEndTimestamp(item) {
    if (!item || typeof item !== 'object') return null;
    const options = [item.best_purchase_option, ...(Array.isArray(item.purchase_options) ? item.purchase_options : []), item];
    for (const option of options) {
      for (const discount of option?.active_discounts || []) {
        const value = Number(discount?.discount_end_date || discount?.discount_expiration);
        if (Number.isFinite(value) && value > 0) return value < 1e12 ? value * 1000 : value;
      }
      const value = Number(option?.discount_end_date || option?.discount_expiration);
      if (Number.isFinite(value) && value > 0) return value < 1e12 ? value * 1000 : value;
    }
    return null;
  }

  function formatWishlistSaleCountdown(milliseconds) {
    const seconds = Math.max(0, Math.floor(milliseconds / 1000));
    const days = Math.floor(seconds / 86400);
    const hours = Math.floor((seconds % 86400) / 3600).toString().padStart(2, '0');
    const minutes = Math.floor((seconds % 3600) / 60).toString().padStart(2, '0');
    const remainder = (seconds % 60).toString().padStart(2, '0');
    return (days ? t('{days}天 ', { days }) : '') + hours + ':' + minutes + ':' + remainder;
  }

  function findWishlistSalePrice(row) {
    const blocks = [...row.querySelectorAll('.discount_block')];
    const discountedBlock = blocks.find(block => {
      if (Number(block.getAttribute('data-discount')) > 0) return true;
      return [...block.querySelectorAll('.discount_pct')].some(element => /^\s*-\s*\d+\s*%\s*$/.test(element.textContent));
    });
    if (discountedBlock) return discountedBlock;

    // Steam's current React wishlist renders prices inside an app link and uses hashed classes.
    const links = [...(row.matches?.('a[href*="/app/"]') ? [row] : []), ...row.querySelectorAll('a[href*="/app/"]')];
    for (const link of links) {
      const accessiblePrice = [...link.querySelectorAll('[aria-label]')].find(element =>
        /(?:(?:立省|节省|save)\s*\d+\s*%|\d+\s*%\s*(?:オフ|割引|off))/i.test(element.getAttribute('aria-label') || '')
      );
      if (accessiblePrice) return link;
      const percent = [...link.querySelectorAll('div, span')].find(element =>
        element.children.length === 0 && /^\s*-\s*\d+\s*%\s*$/.test(element.textContent)
      );
      if (percent) return percent;
    }
    return null;
  }

  function findWishlistSaleBadgePosition(row, price) {
    const priceLink = price.closest?.('a[href*="/app/"]') || price;
    // Find the nearest wrapper containing both the price and cart actions, then
    // place the badge after that wrapper rather than inside the bordered price card.
    for (let parent = priceLink.parentElement; parent && parent !== row; parent = parent.parentElement) {
      if (parent.querySelector('button, [role="button"]') && parent.parentElement) {
        return { container: parent.parentElement, reference: parent.nextSibling };
      }
    }
    const priceContainer = priceLink.parentElement;
    return priceContainer?.parentElement
      ? { container: priceContainer.parentElement, reference: priceContainer.nextSibling }
      : { container: priceContainer, reference: priceLink.nextSibling };
  }

  function normalizeStoreSaleRow(row) {
    return row.closest?.('a.search_result_row, a.tab_item, a.tab_row_item, a.recommendation_link, .store_main_capsule, .store_capsule, .small_cap, .large_cap, .wishlist_row, .wishlistRowItem, [data-rfd-draggable-id^="WishlistItem-"]') ||
      row.closest?.('[data-ds-appid], [data-app-id]') || row;
  }

  function isVisibleSaleRow(row) {
    return row.isConnected && (!row.getClientRects || row.getClientRects().length > 0);
  }

  function storeSaleCountdownStyle() {
    return '.sse-wishlist-sale-expiration{display:block;margin:5px 0 0;color:#9acb7a;font-size:11px;line-height:1.4;white-space:normal;pointer-events:none}.sse-wishlist-sale-expiration.sse-ending-soon{color:#e6a15a}.sse-wishlist-sale-expiration.sse-sale-ended{color:#e46767}' +
      '.tab_row_item .sse-home-sale-expiration{contain:inline-size;margin:2px 0 0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-variant-numeric:tabular-nums;pointer-events:auto}' +
      '.search_result_row .sse-search-sale-expiration{display:block;box-sizing:border-box;width:max-content;max-width:none;margin:0;white-space:nowrap;overflow:visible;text-overflow:clip;text-align:left;font-variant-numeric:tabular-nums;position:absolute;left:0;top:100%;z-index:1;pointer-events:auto}';
  }

  function findStoreSaleBadgePosition(row) {
    if (row.matches('.wishlist_row, .wishlistRowItem, [data-rfd-draggable-id^="WishlistItem-"]') ||
        row.getAttribute?.('data-rfd-draggable-id')?.startsWith('WishlistItem-')) {
      return { ...findWishlistSaleBadgePosition(row, findWishlistSalePrice(row)), className: '', compact: false };
    }
    if (row.matches('a.tab_row_item') && row.closest?.('#home_tabs_row')) {
      const info = row.querySelector(':scope > .tab_item_content > .tab_item_col:not(.tab_item_price)');
      return info ? { container: info, className: 'sse-home-sale-expiration', compact: true } : null;
    }
    if (row.matches('.search_result_row')) {
      const price = row.querySelector('.discount_block');
      if (!price) return null;
      return { container: row, anchor: price, className: 'sse-search-sale-expiration', compact: true };
    }
    return { container: row, className: '', compact: false };
  }

  function measureSearchSaleBadge(row, price) {
    const rowRect = row.getBoundingClientRect();
    const priceRect = price.getBoundingClientRect();
    return {
      top: `${priceRect.bottom - rowRect.top - row.clientTop}px`,
      right: `${rowRect.left + row.clientLeft + row.clientWidth - priceRect.right}px`
    };
  }

  function storeSaleAppId(row) {
    const draggableId = row.getAttribute('data-rfd-draggable-id') || '';
    const wishlistId = draggableId.match(/^WishlistItem-(\d+)/);
    if (wishlistId) return wishlistId[1];
    const ids = new Set();
    for (const element of [row, ...row.querySelectorAll('[data-ds-appid], [data-app-id]')]) {
      const id = element.getAttribute('data-ds-appid') || element.getAttribute('data-app-id') || '';
      if (/^\d+$/.test(id)) ids.add(id);
    }
    const links = [...(row.matches?.('a[href*="/app/"]') ? [row] : []), ...row.querySelectorAll('a[href*="/app/"]')];
    for (const link of links) {
      const id = (link.getAttribute('href') || '').match(/\/app\/(\d+)(?:\/|$|\?)/)?.[1];
      if (id) ids.add(id);
    }
    return ids.size === 1 ? ids.values().next().value : null;
  }

  function initializeStoreSaleCountdown() {
    if (location.hostname !== 'store.steampowered.com' || !GM_getValue('sse_wishlist_sale_enabled', true)) return;

    const log = diagnostics.scope('wishlist-sale');
    const scope = createFeatureScope('wishlist-sale');
    const page = typeof unsafeWindow === 'undefined' ? window : unsafeWindow;
    const initialPath = location.pathname;
    const rowsByApp = new Map();
    const expiryByApp = new Map();
    const queuedApps = new Set();
    const pendingApps = new Set();
    const retryByApp = new Map();
    const refreshedAt = new Map();
    const rowIds = new WeakMap();
    const badges = new Map();
    const searchBadges = new Map();
    const layoutTargets = new Map();
    const pendingLayout = new Set();
    let layoutFrame = null;
    const resizeObserver = typeof ResizeObserver === 'function' ? new ResizeObserver(entries => {
      for (const { target } of entries) {
        const badge = layoutTargets.get(target);
        if (badge) scheduleSearchLayout(badge);
      }
    }) : null;
    let cancelRetry;
    let cancelHydration;
    let flushTimer = null;
    const hydrationWaitStarted = Date.now();

    function scheduleSearchLayout(badge) {
      pendingLayout.add(badge);
      if (layoutFrame !== null || document.hidden) return;
      layoutFrame = window.requestAnimationFrame(() => {
        layoutFrame = null;
        const layouts = [];
        for (const badge of pendingLayout) {
          const state = badges.get(badge);
          if (badge.isConnected && state?.anchor?.isConnected) {
            layouts.push([badge, measureSearchSaleBadge(state.row, state.anchor)]);
          }
        }
        pendingLayout.clear();
        for (const [badge, layout] of layouts) {
          for (const [property, value] of Object.entries(layout)) {
            if (badge.style[property] !== value) badge.style[property] = value;
          }
        }
      });
    }

    function trackSearchBadge(badge, state, anchor) {
      if (state.anchor !== anchor) {
        if (state.anchor) {
          resizeObserver?.unobserve(state.anchor);
          layoutTargets.delete(state.anchor);
        } else {
          searchBadges.set(state.row, badge);
          layoutTargets.set(state.row, badge);
          resizeObserver?.observe(state.row);
        }
        state.anchor = anchor;
        layoutTargets.set(anchor, badge);
        resizeObserver?.observe(anchor);
      }
      scheduleSearchLayout(badge);
    }

    function removeBadge(badge) {
      const state = badges.get(badge);
      if (state?.anchor) {
        for (const target of [state.row, state.anchor]) {
          resizeObserver?.unobserve(target);
          layoutTargets.delete(target);
        }
        searchBadges.delete(state.row);
        pendingLayout.delete(badge);
      }
      badges.delete(badge);
      badge.remove();
    }

    if (!document.getElementById('sse-store-sale-style')) {
      const style = document.createElement('style');
      style.id = 'sse-store-sale-style';
      style.textContent = storeSaleCountdownStyle();
      document.head.appendChild(style);
      scope.own(() => style.remove());
    }

    function isDiscounted(row) {
      return Boolean(findWishlistSalePrice(row));
    }

    function renderExpiry(appId, rows = rowsByApp.get(appId)) {
      if (!scope.active) return;
      const endTime = expiryByApp.get(appId);
      if (!rows) return;
      if (!endTime) {
        if (expiryByApp.has(appId)) for (const row of rows) {
          const badge = row.querySelector('.sse-wishlist-sale-expiration');
          if (badge) removeBadge(badge);
        }
        return;
      }
      for (const row of rows) {
        if (!isVisibleSaleRow(row) || storeSaleAppId(row) !== appId) continue;
        const price = findWishlistSalePrice(row);
        if (!price) continue;
        const position = isWishlistPage()
          ? { ...findWishlistSaleBadgePosition(row, price), className: '', compact: false }
          : findStoreSaleBadgePosition(row);
        if (!position?.container) continue;
        const existing = row.querySelector('.sse-wishlist-sale-expiration');
        const state = badges.get(existing);
        if (state?.endTime === endTime && existing.parentElement === position.container) {
          if (position.anchor && state.anchor !== position.anchor) trackSearchBadge(existing, state, position.anchor);
          continue;
        }
        if (existing) removeBadge(existing);
        const badge = document.createElement('span');
        badge.className = 'sse-wishlist-sale-expiration' + (position.className ? ' ' + position.className : '');
        badge.dataset.endTime = String(endTime);
        if (position.anchor) {
          if (getComputedStyle(position.container).position === 'static') position.container.style.position = 'relative';
          // Let CSS keep the right edge aligned as the countdown text changes width.
          badge.style.left = 'auto';
        }
        const endDate = new Date(endTime);
        const dateText = t('{year}年{month}月{day}日 {time}', { year: endDate.getFullYear(), month: endDate.getMonth() + 1, day: endDate.getDate(),
          time: endDate.getHours().toString().padStart(2, '0') + ':' + endDate.getMinutes().toString().padStart(2, '0') });
        badge.title = t('折扣结束时间：{date}', { date: endDate.toLocaleString(i18n.locale) });
        const next = { row, endTime, dateText, compact: position.compact, search: Boolean(position.anchor) };
        badges.set(badge, next);
        position.container.insertBefore(badge, position.reference || null);
        if (position.anchor) trackSearchBadge(badge, next, position.anchor);
      }
    }

    function updateCountdowns() {
      const now = Date.now();
      if (document.hidden) return;
      for (const [badge, state] of badges) {
        if (!badge.isConnected) { removeBadge(badge); continue; }
        const remaining = state.endTime - now;
        const ended = remaining <= 0;
        const prefix = state.compact ? '' : t('折扣结束：{date} · ', { date: state.dateText });
        const text = prefix + (ended ? t('已结束') + (state.search ? ` · ${state.dateText}` : '')
          : t('剩余 {time}', { time: formatWishlistSaleCountdown(remaining) }));
        if (badge.textContent !== text) badge.textContent = text;
        const endingSoon = !ended && remaining <= 3600000;
        if (state.ended !== ended || state.endingSoon !== endingSoon) {
          badge.classList.toggle('sse-sale-ended', ended);
          badge.classList.toggle('sse-ending-soon', endingSoon);
          state.ended = ended;
          state.endingSoon = endingSoon;
        }
      }
    }

    function hasVisibleSaleRow(id) {
      return [...(rowsByApp.get(id) || [])].some(row => isVisibleSaleRow(row) && storeSaleAppId(row) === id && isDiscounted(row));
    }

    function scheduleRetry() {
      cancelRetry?.();
      const times = [...retryByApp].filter(([id, state]) => !pendingApps.has(id) && Number.isFinite(state.at) && hasVisibleSaleRow(id)).map(([, state]) => state.at);
      if (!times.length) return;
      cancelRetry = scope.timeout(() => {
        cancelRetry = null;
        for (const [id, state] of retryByApp) {
          if (state.at <= Date.now() && rowsByApp.has(id)) queuedApps.add(id);
        }
        flushQueuedApps();
        scheduleRetry();
      }, Math.max(1, Math.min(...times) - Date.now()));
    }

    async function fetchExpirations(appIds) {
      if (!scope.active || location.hostname !== 'store.steampowered.com' || location.pathname !== initialPath) return;
      for (let offset = 0; offset < appIds.length; offset += 100) {
        if (!scope.active) return;
        const claimed = appIds.slice(offset, offset + 100);
        const batch = claimed.filter(hasVisibleSaleRow);
        for (const id of claimed) if (!batch.includes(id)) pendingApps.delete(id);
        if (!batch.length) continue;
        try {
          const session = readStoreSession(document, page);
          const payload = {
            ids: batch.map(appid => ({ appid: Number(appid) })),
            context: { language: session.language || 'schinese', country_code: session.country || 'US', steam_realm: 1 },
            data_request: { include_all_purchase_options: true }
          };
          const url = 'https://api.steampowered.com/IStoreBrowseService/GetItems/v1/?input_json=' + encodeURIComponent(JSON.stringify(payload));
          const response = JSON.parse(await requestQueue.enqueue(() => gmGet(url, { signal: scope.signal }), { signal: scope.signal }));
          const items = validateStoreItems(response);
          if (!scope.active) return;
          for (const id of batch) { expiryByApp.set(id, null); refreshedAt.set(id, Date.now()); retryByApp.delete(id); }
          for (const item of items) {
            const id = String(item.appid || item.id || '');
            if (batch.includes(id)) expiryByApp.set(id, wishlistSaleEndTimestamp(item));
          }
          log.debug('expiry.loaded', '已读取愿望单折扣结束时间', { requested: batch.length, found: items.length });
        } catch (error) {
          if (!scope.active) return;
          for (const id of batch) {
            const failures = (retryByApp.get(id)?.failures || 0) + 1;
            retryByApp.set(id, { failures, at: Date.now() + Math.min(900000, 30000 * 2 ** Math.min(failures - 1, 5)) });
          }
          log.warn('expiry.failed', '读取愿望单折扣结束时间失败，稍后重试', { count: batch.length, error });
        } finally {
          batch.forEach(id => pendingApps.delete(id));
        }
        for (const id of batch) {
          renderExpiry(id);
        }
      }
      pruneRows();
      updateCountdowns();
      scheduleRetry();
    }

    function flushQueuedApps() {
      flushTimer = null;
      const appIds = [...queuedApps].filter(id => !pendingApps.has(id) && hasVisibleSaleRow(id) &&
        (!retryByApp.has(id) || retryByApp.get(id).at <= Date.now()));
      queuedApps.clear();
      if (!appIds.length) return;
      // Claim all batches before awaiting, so a concurrent scan cannot enqueue them twice.
      appIds.forEach(id => pendingApps.add(id));
      fetchExpirations(appIds).catch(error => { if (scope.active) log.error('expiry.unexpected', '折扣处理异常', { error }); });
    }

    function scan(rows, layoutChanged = true) {
      if (isWishlistPage() && page.SSR && !page.SSR.hydrated && Date.now() - hydrationWaitStarted < 15000) {
        if (!cancelHydration) cancelHydration = scope.timeout(() => { cancelHydration = null; scanner.scan(); }, 500);
        return;
      }
      const candidates = new Set();
      for (const node of rows) {
        if (node.matches('div[data-index]') && node.querySelector('[data-rfd-draggable-id^="WishlistItem-"]')) continue;
        candidates.add(normalizeStoreSaleRow(node));
      }
      for (const row of candidates) {
        if (!isVisibleSaleRow(row)) continue;
        const appId = storeSaleAppId(row);
        const previous = rowIds.get(row);
        if (previous && previous !== appId) {
          rowsByApp.get(previous)?.delete(row);
          row.querySelectorAll('.sse-wishlist-sale-expiration').forEach(removeBadge);
        }
        rowIds.set(row, appId);
        if (!appId) continue;
        if (!isDiscounted(row)) {
          row.querySelectorAll('.sse-wishlist-sale-expiration').forEach(removeBadge);
          continue;
        }
        if (!rowsByApp.has(appId)) rowsByApp.set(appId, new Set());
        rowsByApp.get(appId).add(row);
        if (expiryByApp.has(appId)) renderExpiry(appId, [row]);
        const badge = searchBadges.get(row);
        if (layoutChanged && badge) scheduleSearchLayout(badge);
        const expires = expiryByApp.get(appId) || 0;
        const ttl = expires ? 300000 : 60000;
        if ((!refreshedAt.has(appId) || Date.now() - refreshedAt.get(appId) >= ttl) && !pendingApps.has(appId)) queuedApps.add(appId);
      }
      pruneRows();
      updateCountdowns();
      if (queuedApps.size && !flushTimer) flushTimer = scope.timeout(flushQueuedApps, 180);
    }
    function pruneRows(removed = []) {
      for (const node of removed) {
        const rows = [node, ...(node.querySelectorAll?.(PAGE_ADAPTERS.wishlist.rows + ',' + PAGE_ADAPTERS.storeSale.rows) || [])];
        for (const row of rows) {
          const id = rowIds.get(row);
          if (!id || row.isConnected) continue;
          rowsByApp.get(id)?.delete(row);
          row.querySelectorAll?.('.sse-wishlist-sale-expiration').forEach(removeBadge);
          rowIds.delete(row);
        }
      }
      for (const [appId, appRows] of rowsByApp) {
        for (const row of appRows) if (storeSaleAppId(row) !== appId || !isDiscounted(row)) {
          appRows.delete(row);
          row.querySelectorAll('.sse-wishlist-sale-expiration').forEach(removeBadge);
        }
        if (!appRows.size) {
          rowsByApp.delete(appId); expiryByApp.delete(appId); refreshedAt.delete(appId); retryByApp.delete(appId); queuedApps.delete(appId);
        }
      }
      for (const badge of badges.keys()) if (!badge.isConnected) removeBadge(badge);
    }

    const saleRows = PAGE_ADAPTERS.wishlist.rows + ',' + PAGE_ADAPTERS.storeSale.rows;
    const scanner = createDomScanner({ scope, selector: saleRows, process: rows => scan(rows),
      attributes: ITEM_ATTRIBUTES,
      characterData: '.discount_pct, :is(' + saleRows + ') a[href*="/app/"] :is(div, span), ' +
        'a[href*="/app/"]:is(' + saleRows + ') :is(div, span)',
      name: 'wishlist-sale', removed: pruneRows, delay: 300 });
    const homeTabs = document.querySelector('#home_tabs_row');
    if (homeTabs) {
      // Steam switches tabs by changing the existing panels' inline display styles.
      const observer = new MutationObserver(records => scanner.notify(records.filter(record => record.target.matches('.home_tab_content'))));
      observer.observe(homeTabs, { subtree: true, attributes: true, attributeFilter: ['style', 'hidden'] });
      scope.own(() => observer.disconnect());
    }
    const refreshSearchLayout = () => { for (const badge of searchBadges.values()) scheduleSearchLayout(badge); };
    scope.listen(window, 'resize', refreshSearchLayout, { passive: true });
    scope.interval(updateCountdowns, 1000);
    scope.interval(() => { if (!document.hidden) scan([...rowsByApp.values()].flatMap(rows => [...rows]), false); }, 60000);
    scope.listen(document, 'visibilitychange', () => {
      if (!document.hidden) { updateCountdowns(); refreshSearchLayout(); scanner.scan(); }
    });
    scope.own(() => {
      resizeObserver?.disconnect();
      if (layoutFrame !== null) window.cancelAnimationFrame(layoutFrame);
      pendingLayout.clear(); layoutTargets.clear(); searchBadges.clear();
      for (const badge of badges.keys()) badge.remove();
      badges.clear(); rowsByApp.clear(); queuedApps.clear(); pendingApps.clear();
    });
    log.info('initialize', '愿望单及商店列表折扣结束时间和倒计时已启用');
  }

  function initializeWishlistSaleCountdown() { return initializeStoreSaleCountdown(); }

  // ---- game-hover.js ----
  const GAME_HOVER_ROWS = '.search_result_row, .tab_item, .tab_row_item, .recommendation_link, .store_main_capsule, .store_capsule, .small_cap, .large_cap, .wishlist_row, .wishlistRowItem, [data-rfd-draggable-id^="WishlistItem-"]';
  const GAME_HOVER_ITEMS = `${GAME_HOVER_ROWS}, a[href*="/app/"], [data-ds-appid], [data-app-id], #appHubAppName`;
  const GAME_HOVER_APP_PATH = /^\/app\/(\d+)(?:\/|$)/;
  const GAME_HOVER_STORE_ORIGIN = 'https://store.steampowered.com';
  const GAME_HOVER_ACTIVITY = '#blotter_content, .blotter_block';
  const GAME_HOVER_NON_APP = '[data-ds-bundleid], [data-ds-packageid]';
  const GAME_HOVER_GAP = 8;
  const GAME_HOVER_MARGIN = 8;

  /**
   * @typedef {Object} GameHoverDetails
   * @property {string} name
   * @property {string} publishers
   * @property {string} developers
   * @property {string} [franchises]
   * @property {boolean | null} earlyAccess
   * @property {string[][] | null} [languages]
   * @property {string} [languageSummary]
   * @property {string[]} tags
   * @property {string} [description]
   * @property {string | null} [reviews]
   */

  function isGameHoverPage() {
    return location.hostname === 'store.steampowered.com' ||
      (location.hostname === 'steamcommunity.com' && /^\/(?:my|(?:id|profiles)\/[^/]+)\/home\/?$/i.test(location.pathname));
  }

  /** @returns {{row: Element, id: string} | null} */
  function findActivityGameHoverItem(target) {
    const link = target?.closest?.('a[href]');
    if (!link?.textContent.trim() || !link.closest(GAME_HOVER_ACTIVITY)) return null;

    const url = new URL(link.href, location.href);
    if (url.origin !== GAME_HOVER_STORE_ORIGIN && url.origin !== 'https://steamcommunity.com') return null;
    const id = itemRef('app', GAME_HOVER_APP_PATH.exec(url.pathname)?.[1])?.id;
    return id ? { row: link, id } : null;
  }

  /** @returns {{row: Element, id: string} | null} */
  function findGameHoverItem(target) {
    if (location.hostname === 'steamcommunity.com') return findActivityGameHoverItem(target);
    const closest = target?.closest?.(GAME_HOVER_ITEMS);
    if (!closest) return null;
    if (closest.id === 'appHubAppName') {
      const id = GAME_HOVER_APP_PATH.exec(location.pathname)?.[1];
      return id ? { row: closest, id } : null;
    }
    const row = closest.closest(GAME_HOVER_ROWS);
    const link = target.closest('a[href]');
    let linkId;
    if (link) {
      const url = new URL(link.href, location.href);
      if (url.origin !== location.origin || /^\/(sub|bundle)\//.test(url.pathname)) return null;
      linkId = GAME_HOVER_APP_PATH.exec(url.pathname)?.[1];
    }
    if (row && !row.matches(GAME_HOVER_NON_APP)) {
      const id = itemRef('app', row === link ? linkId : storeSaleAppId(row))?.id;
      if (id && (!linkId || id === linkId)) return { row, id };
    }
    if (linkId) return { row: link, id: linkId };
    if (row || closest.matches(GAME_HOVER_NON_APP)) return null;
    const id = itemRef('app', storeSaleAppId(closest))?.id;
    return id ? { row: closest, id } : null;
  }

  /** @returns {GameHoverDetails | null} */
  function parseGameHoverPage(doc, id) {
    const canonical = doc.querySelector('link[rel="canonical"]')?.getAttribute('href');
    const name = doc.querySelector('#appHubAppName, .apphub_AppName')?.textContent.trim() ||
      doc.querySelector('meta[property="og:title"]')?.getAttribute('content')?.trim();
    if (!name || (canonical && itemFromLink(canonical)?.id !== id)) return null;
    if (!doc.querySelector('.game_description_snippet, #appHubAppName, .apphub_AppName')) return null;

    function uniqueTexts(selector) {
      const texts = Array.from(doc.querySelectorAll(selector), node => node.textContent.trim());
      return [...new Set(texts.filter(Boolean))];
    }

    function companyNames(type) {
      const selectors = [
        `#${type}_row .summary a`,
        `.dev_row .summary a[href*="/${type}/"]`,
        `.dev_row .summary a[href*="?${type}="]`,
        `.dev_row .summary a[href*="&${type}="]`
      ];
      return uniqueTexts(selectors.join(', ')).join(i18n.listSeparator);
    }

    return {
      name,
      publishers: companyNames('publisher'),
      developers: companyNames('developer') || uniqueTexts('#developers_list a').join(i18n.listSeparator),
      franchises: uniqueTexts('#franchise_row a').join(i18n.listSeparator) || companyNames('franchise'),
      earlyAccess: Boolean(doc.querySelector('.early_access_header, .early_access_banner, #earlyAccessHeader')),
      languages: parseGameHoverLanguages(doc),
      tags: uniqueTexts('.glance_tags a.app_tag').slice(0, 5),
      description: doc.querySelector('.game_description_snippet')?.textContent.trim(),
      reviews: parseGameHoverStoreReviews(doc)
    };
  }

  /** @returns {string[][] | null} */
  function parseGameHoverLanguages(doc) {
    const rows = doc.querySelectorAll('table.game_language_options tr');
    if (!rows.length) return null;

    const languages = [[], [], []];
    for (const row of rows) {
      const cells = row.querySelectorAll('td');
      if (cells.length < 4) continue;
      const language = cells[0].textContent.trim();
      if (!language) continue;

      for (const [index, supportedLanguages] of languages.entries()) {
        const supportCell = cells[index + 1];
        if (supportCell.querySelector('.checkmark') || /[✔✓]/.test(supportCell.textContent)) {
          supportedLanguages.push(language);
        }
      }
    }
    return languages;
  }

  /** @returns {string} */
  function formatGameHoverReviews(percent, total) {
    if (!total) return t('暂无评测（0 条）');
    return t('{percent}% 好评（{total} 条）', { percent, total: total.toLocaleString(i18n.locale) });
  }

  /** @returns {string | null} */
  function gameHoverReviews(data) {
    const { total_positive: positive, total_reviews: total } = (data?.response || data)?.query_summary || {};
    if (data?.success === 0 || !Number.isSafeInteger(total) || !Number.isSafeInteger(positive) || positive < 0 || total < positive) return null;
    return formatGameHoverReviews(total ? Math.round(positive * 100 / total) : 0, total);
  }

  /** @returns {string | null} */
  function parseGameHoverStoreReviews(doc) {
    const row = doc.querySelector('#userReviews [itemprop="aggregateRating"]') ||
      doc.querySelector('#userReviews [data-tooltip-html].user_reviews_summary_row:last-child, #userReviews [data-store-tooltip].user_reviews_summary_row:last-child');
    const summary = row?.getAttribute('data-tooltip-html') || row?.getAttribute('data-store-tooltip');
    const normalized = summary?.normalize('NFKC');
    const percent = normalized?.match(/(\d+)\s*%/)?.[1];
    if (percent == null || Number(percent) > 100) return null;
    const count = row.querySelector('[itemprop="reviewCount"]')?.getAttribute('content') ||
      normalized.replace(/\d+\s*%/, '').match(/\d[\d,. ]*/)?.[0];
    const total = Number(count?.replace(/[^0-9]/g, ''));
    return Number.isSafeInteger(total) && total > 0 ? t('{reviews} · 商店摘要', { reviews: formatGameHoverReviews(Number(percent), total) }) : null;
  }

  /** @returns {GameHoverDetails | null} */
  function gameHoverAppDetails(data, id) {
    const entry = data?.[id];
    const app = entry?.data;
    if (!entry?.success || String(app?.steam_appid) !== id || typeof app.name !== 'string') return null;
    function names(value) {
      return Array.isArray(value) ? value.filter(name => typeof name === 'string').join(i18n.listSeparator) : '';
    }
    function plainText(value) {
      return parseGameHoverHtml(typeof value === 'string' ? value : '').textContent.trim();
    }
    return {
      name: app.name,
      publishers: names(app.publishers),
      developers: names(app.developers),
      earlyAccess: Array.isArray(app.genres) ? app.genres.some(genre => Number(genre?.id) === 70) : null,
      languageSummary: plainText(app.supported_languages),
      tags: [],
      description: plainText(app.short_description)
    };
  }

  /** @returns {DocumentFragment} */
  function parseGameHoverHtml(html) {
    // Template contents stay inert, including images and inline handlers from Steam's HTML.
    const template = document.createElement('template');
    template.innerHTML = html;
    return template.content;
  }

  /** @returns {Promise<GameHoverDetails | null>} */
  async function loadGameHoverDetails(id, language, options) {
    if (location.origin === GAME_HOVER_STORE_ORIGIN && GAME_HOVER_APP_PATH.exec(location.pathname)?.[1] === id) {
      const details = parseGameHoverPage(document, id);
      if (details) return details;
    }

    const storePage = new URL(`/app/${id}/`, GAME_HOVER_STORE_ORIGIN);
    storePage.searchParams.set('l', language);
    try {
      const html = await gmGet(storePage.href, options);
      const details = parseGameHoverPage(parseGameHoverHtml(html), id);
      if (details) return details;
    } catch (error) {
      if (options.signal.aborted || error.status === 429) throw error;
    }

    const fallback = new URL('/api/appdetails', GAME_HOVER_STORE_ORIGIN);
    fallback.searchParams.set('appids', id);
    fallback.searchParams.set('l', language);
    const json = await gmGet(fallback.href, options);
    return gameHoverAppDetails(JSON.parse(json), id);
  }

  async function loadGameHoverTagNames(language, options) {
    const url = new URL('https://api.steampowered.com/IStoreService/GetTagList/v1/');
    url.searchParams.set('language', language);
    const { response } = JSON.parse(await gmGet(url.href, { ...options, anonymous: true }));
    if (!Array.isArray(response?.tags)) throw invalidResponse('缺少 Steam 标签名称列表');
    const names = new Map();
    for (const tag of response.tags) {
      if (typeof tag?.name === 'string' && tag.name.trim()) names.set(tag.tagid, tag.name.trim());
    }
    return names;
  }

  async function fillGameHoverMetadata(details, id, session, options, tagNames) {
    if (!details || (details.franchises && details.tags.length >= 5)) return details;

    const url = new URL('https://api.steampowered.com/IStoreBrowseService/GetItems/v1/');
    url.searchParams.set('input_json', JSON.stringify({
      ids: [{ appid: Number(id) }],
      context: { language: session.language, country_code: session.country || 'US', steam_realm: 1 },
      data_request: { include_basic_info: true, include_tag_count: 5 }
    }));
    const { response } = JSON.parse(await gmGet(url.href, { ...options, anonymous: true }));
    if (!Array.isArray(response?.store_items)) throw invalidResponse('缺少 Steam 商品列表');
    const item = response.store_items.find(entry => String(entry?.appid) === id);
    if (!item) return details;

    const enriched = { ...details };
    if (!enriched.franchises && item.basic_info) {
      const franchises = item.basic_info.franchises;
      if (franchises == null || Array.isArray(franchises)) {
        const names = (franchises || []).map(entry => entry?.name).filter(name => typeof name === 'string');
        enriched.franchises = [...new Set(names.map(name => name.trim()).filter(Boolean))].join(i18n.listSeparator);
      }
    }
    if (enriched.tags.length < 5 && Array.isArray(item.tags) && item.tags.length) {
      try {
        const names = await tagNames.get(session.language);
        const tags = item.tags.slice(0, 5).map(tag => names.get(tag?.tagid)).filter(Boolean);
        if (tags.length > enriched.tags.length) enriched.tags = tags;
      } catch (error) {
        if (!options.signal.aborted) diagnostics.scope('game-hover').debug('tags.unavailable', 'Steam 标签名称暂不可用', { id, error });
      }
    }
    return enriched;
  }

  /** @returns {Promise<string | null>} */
  async function loadGameHoverReviews(id, options) {
    const url = new URL('https://api.steampowered.com/IUserReviewsService/GetAppReviews/v1/');
    url.searchParams.set('input_json', JSON.stringify({
      appid: Number(id), languages: ['all'], filter: 0, cursor: '*', review_type: 0, purchase_type: 1, num_per_page: 1
    }));
    return gameHoverReviews(JSON.parse(await gmGet(url.href, { ...options, anonymous: true })));
  }

  /** @returns {{side: 'left' | 'above' | 'below' | 'overlay', width: number, left: number, maxHeight: number}} */
  function gameHoverPlacement(rect, viewport) {
    const preferredWidth = 324;
    const gap = GAME_HOVER_GAP;
    const margin = GAME_HOVER_MARGIN;
    const leftSpace = rect.left - gap - margin;
    if (leftSpace >= 216) {
      const width = Math.min(preferredWidth, leftSpace);
      return { side: 'left', width, left: rect.left - gap - width, maxHeight: viewport.height - 2 * margin };
    }

    const above = Math.max(0, rect.top - gap - margin);
    const below = Math.max(0, viewport.height - rect.bottom - gap - margin);
    const width = Math.min(preferredWidth, viewport.width - 2 * margin);
    const left = Math.max(margin, Math.min(rect.left, viewport.width - margin - width));
    const verticalSpace = Math.max(above, below);
    if (verticalSpace < 96) return { side: 'overlay', width, left, maxHeight: viewport.height - 2 * margin };
    return { side: above > below ? 'above' : 'below', width, left, maxHeight: verticalSpace };
  }

  /** @returns {void} */
  function initializeGameHover() {
    const scope = createFeatureScope('game-hover');
    const log = diagnostics.scope('game-hover');
    const page = typeof unsafeWindow === 'undefined' ? window : unsafeWindow;
    const session = readStoreSession(document, page);
    const options = { signal: scope.signal, timeout: 8000 };
    const queue = new RequestQueue(2);
    const tagNames = createAsyncCache({ ttl: 24 * 3600000, load: language => loadGameHoverTagNames(language, options) });
    const reviewCache = createAsyncCache({
      ttl: 10 * 60000,
      async load(id) { return queue.enqueue(() => loadGameHoverReviews(id, options), options); }
    });
    const detailsCache = createAsyncCache({
      ttl: 30 * 60000,
      async load(id) { return queue.enqueue(() => loadGameHoverDetails(id, session.language, options), options); }
    });
    log.info('initialize', '游戏悬停详情已启用');

    const tooltip = createElement('div');
    tooltip.id = 'sse-game-hover';
    tooltip.lang = i18n.language;
    tooltip.hidden = true;
    tooltip.setAttribute('role', 'tooltip');
    const body = createElement('div', undefined, 'sse-game-hover-body');
    tooltip.appendChild(body);
    document.body.appendChild(tooltip);

    let current;
    let cancelOpen;
    let cancelClose;

    function hide() {
      cancelOpen?.();
      cancelClose?.();
      cancelOpen = null;
      cancelClose = null;
      current = null;
      tooltip.hidden = true;
    }
    scope.own(hide);
    scope.own(() => tooltip.remove());

    function place() {
      if (tooltip.hidden) return;
      const row = current.row;
      if (!row.isConnected) { hide(); return; }
      const rect = row.getBoundingClientRect();
      const viewport = { width: document.documentElement.clientWidth, height: document.documentElement.clientHeight };
      if (!rect.width || !rect.height || rect.bottom <= 0 || rect.top >= viewport.height) { hide(); return; }
      const placement = gameHoverPlacement(rect, viewport);
      tooltip.dataset.side = placement.side;
      tooltip.style.left = `${placement.left}px`;
      tooltip.style.width = `${placement.width}px`;
      body.style.maxHeight = `${placement.maxHeight}px`;
      const height = tooltip.offsetHeight;
      let top = rect.top;
      if (placement.side === 'above') top = rect.top - GAME_HOVER_GAP - height;
      else if (placement.side === 'below') top = rect.bottom + GAME_HOVER_GAP;
      const margin = GAME_HOVER_MARGIN;
      const y = Math.max(margin, Math.min(top, viewport.height - height - margin));
      tooltip.style.top = `${y}px`;
      const rowCenter = rect.top + rect.height / 2;
      const arrowOffset = Math.max(12, Math.min(rowCenter - y, height - 12));
      tooltip.style.setProperty('--sse-game-hover-arrow', `${arrowOffset}px`);
    }

    function appendField(label, value) {
      const line = createElement('div');
      line.append(createElement('strong', `${label} · `), value || '—');
      body.appendChild(line);
    }

    function render(item) {
      if (current !== item || !scope.active) return;
      const { details, reviews } = item;
      body.replaceChildren();
      if (details?.name) body.appendChild(createElement('div', details.name, 'sse-game-hover-title'));
      if (details) {
        appendField(t('发行商'), details.publishers);
        appendField(t('开发者'), details.developers);
        let series = details.franchises;
        if (!series) {
          if (item.metadataPending) series = t('正在读取…');
          else series = details.franchises === '' ? t('Steam 未列出') : t('暂不可用');
        }
        appendField(t('系列'), series);
      }
      const loadingReviews = reviews === undefined || details === undefined;
      appendField(t('评测'), reviews || details?.reviews || (loadingReviews ? t('正在读取…') : t('暂不可用')));
      if (details) {
        let earlyAccess = t('暂不可用');
        if (details.earlyAccess != null) earlyAccess = details.earlyAccess ? t('是') : t('否');
        appendField(t('抢先体验'), earlyAccess);
        if (details.languages) {
          ['界面', '完整音频', '字幕'].forEach((label, index) => appendField(t(label), details.languages[index].join(i18n.listSeparator)));
        } else appendField(t('语言支持'), details.languageSummary || t('暂不可用'));
        if (details.tags.length) {
          const tags = createElement('div', undefined, 'sse-game-hover-tags');
          tags.append(...details.tags.map(tag => createElement('span', tag)));
          body.append(createElement('strong', t('标签')), tags);
        } else appendField(t('标签'), item.metadataPending ? t('正在读取…') : t('暂不可用'));
        appendField(t('简介'), details.description);
      } else {
        body.appendChild(createElement('div', details === undefined ? t('正在读取游戏详情…') : t('商店详情暂不可用。')));
      }
      place();
    }

    function renderWhenLoaded(item, field, cache) {
      cache.get(item.id).then(
        value => { item[field] = value; },
        () => { item[field] = null; }
      ).then(() => render(item));
    }

    const metadataCache = createAsyncCache({
      ttl: 30 * 60000,
      load: (id, details) => queue.enqueue(() => fillGameHoverMetadata(details, id, session, options, tagNames), options)
    });

    async function renderDetails(item) {
      item.details = await detailsCache.get(item.id).catch(() => null);
      if (current !== item || !scope.active) return;
      if (item.details && (!item.details.franchises || item.details.tags.length < 5)) {
        item.metadataPending = true;
        render(item);
        try {
          item.details = await metadataCache.get(item.id, item.details);
        } catch (error) {
          if (scope.active) log.debug('metadata.unavailable', 'Steam 系列及标签暂不可用', { id: item.id, error });
        }
        item.metadataPending = false;
      }
      render(item);
    }

    function open(item) {
      tooltip.hidden = false;
      body.scrollTop = 0;
      render(item);
      if (current !== item) return;
      renderDetails(item);
      renderWhenLoaded(item, 'reviews', reviewCache);
    }

    function closeSoon() {
      if (!cancelClose) cancelClose = scope.timeout(hide, 180);
    }

    scope.listen(document, 'pointerover', event => {
      if (event.pointerType === 'touch') return;
      if (tooltip.contains(event.target) || current?.row.contains(event.target)) {
        cancelClose?.();
        cancelClose = null;
        return;
      }
      // Allow the pointer to travel over the gap between the row and the tooltip.
      const item = findGameHoverItem(event.target);
      if (!item) return;
      hide();
      current = item;
      cancelOpen = scope.timeout(() => open(item), 420);
    }, true);
    scope.listen(document, 'pointerout', event => {
      if (!current || event.pointerType === 'touch') return;
      const contains = target => tooltip.contains(target) || current.row.contains(target);
      const next = event.relatedTarget?.nodeType ? event.relatedTarget : null;
      if (!contains(event.target) || contains(next)) return;
      if (tooltip.hidden) hide();
      else closeSoon();
    }, true);
    scope.listen(window, 'scroll', event => {
      if (!event.target?.nodeType || !tooltip.contains(event.target)) hide();
    }, { capture: true, passive: true });
    scope.listen(window, 'resize', place, { passive: true });
    scope.listen(window, 'blur', hide);
    scope.listen(document, 'keydown', event => { if (event.key === 'Escape') hide(); });
    const observer = new MutationObserver(() => { if (current && !current.row.isConnected) hide(); });
    observer.observe(document.body, { childList: true, subtree: true });
    scope.own(() => observer.disconnect());
  }

  // ---- main.js ----
  function initialize() {
    const log = diagnostics.scope('core');
    const boot = log.begin('initialize', { host: location.hostname, level: diagnostics.getLevel() }, 'info');
    addStyle();
    boot.debug('styles', '基础样式已加载');
    GM_registerMenuCommand(t('设置'), openSettingsUI);
    GM_registerMenuCommand(t('清除缓存'), clearScriptCaches);
    boot.debug('settings', '设置菜单已注册');
    startFeatureRuntime();
    boot.end('功能启动已调度，异步任务由各模块记录结果');
  }

  let familyLibrary;
  const FEATURE_DEFINITIONS = [
    { name: 'regional-prices', key: 'sse_extra_enabled', match: () => location.hostname === 'store.steampowered.com', start: startObserver },
    { name: 'conversion', key: 'sse_convert_enabled', match: () => /^(store\.steampowered\.com|steamcommunity\.com|checkout\.steampowered\.com)$/.test(location.hostname), start: () => conversion.start() },
    { name: 'family', match: () => true, start: () => { familyLibrary = initializeFamilyLibrary(); } },
    { name: 'cart', key: 'sse_cart_enabled', match: () => /^(store\.steampowered\.com|steamcommunity\.com)$/.test(location.hostname), start: initializeCartTools },
    { name: 'friends', match: () => location.hostname === 'steamcommunity.com' && /\/friends\/?$/i.test(location.pathname), start: initializeFriendTools },
    { name: 'restrictions', key: 'sse_restrictions_enabled', match: () => /^(store\.steampowered\.com|steamcommunity\.com)$/.test(location.hostname), start: initializeRestrictionBadges },
    { name: 'wishlist-sale', key: 'sse_wishlist_sale_enabled', match: () => location.hostname === 'store.steampowered.com', start: initializeStoreSaleCountdown },
    { name: 'game-hover', key: 'sse_game_hover_enabled', match: () => isGameHoverPage(), start: initializeGameHover }
  ];

  function watchHistory(scope, page, onNavigate) {
    for (const method of ['pushState', 'replaceState']) {
      try {
        const history = page.history;
        const original = history?.[method];
        if (typeof original !== 'function') continue;
        const descriptor = Object.getOwnPropertyDescriptor(history, method);
        const wrapped = function (...args) {
          const result = Reflect.apply(original, this, args);
          onNavigate();
          return result;
        };
        history[method] = wrapped;
        scope.own(() => {
          if (history[method] !== wrapped) return;
          if (descriptor) Object.defineProperty(history, method, descriptor);
          else delete history[method];
        });
      } catch (error) {
        diagnostics.scope('core').debug('history.hook.failed', '无法监听历史记录方法', { method, error });
      }
    }
  }

  function startFeatureRuntime() {
    const runtime = createFeatureScope('runtime');
    const page = typeof unsafeWindow === 'undefined' ? window : unsafeWindow;
    const settingKeys = ['sse_extra_enabled', 'sse_convert_enabled', 'sse_cart_enabled',
      'sse_family_enabled', 'sse_family_auto', 'sse_restrictions_enabled', 'sse_wishlist_sale_enabled', 'sse_game_hover_enabled'];
    const settingListenersAvailable = typeof GM_addValueChangeListener === 'function';
    const activeFeatures = new Set();
    let settings = null;
    let settingsDirty = true;
    let route, ready, user;
    let navigationQueued = false;
    function scheduleNavigation() {
      if (!runtime.active || navigationQueued) return;
      navigationQueued = true;
      Promise.resolve().then(() => {
        navigationQueued = false;
        if (runtime.active) reconcile();
      });
    }
    function reconcile(checkAccount = false) {
      try { reconcileFeatures(checkAccount); }
      catch (error) { diagnostics.scope('core').error('runtime.failed', '页面功能协调失败', { error }); }
    }
    function reconcileFeatures(checkAccount) {
      const nextRoute = location.href;
      const nextReady = isStorePageReady();
      const routeChanged = nextRoute !== route;
      const previousSettings = settings;
      if (!settings || settingsDirty || !settingListenersAvailable) {
        settings = Object.fromEntries(settingKeys.map(key => [key, GM_getValue(key, true)]));
        settingsDirty = false;
      }
      const settingChanged = key => settings[key] !== previousSettings?.[key];
      const contextChanged = routeChanged || nextReady !== ready || (settings !== previousSettings && settingKeys.some(settingChanged));
      if (!checkAccount && !contextChanged) return;
      const nextUser = page.UserConfig?.steamid || page.g_steamID || page.g_AccountID || '';
      const restart = routeChanged || nextUser !== user;
      if (!restart && !contextChanged) return;
      route = nextRoute;
      ready = nextReady;
      user = nextUser;
      const changes = [];
      for (const feature of FEATURE_DEFINITIONS) {
        const enabled = !feature.key || settings[feature.key];
        // Do not modify server HTML before Steam's React root has adopted it.
        const active = Boolean(ready && enabled && feature.match());
        // Family initialization also owns its management UI, so its switches restart it
        // without preventing initialization when marking is disabled.
        const familyChanged = feature.name === 'family' && (settingChanged('sse_family_enabled') || settingChanged('sse_family_auto'));
        if (active !== activeFeatures.has(feature.name) || (active && (restart || familyChanged))) changes.push({ feature, active });
      }
      for (const { feature } of changes) featureScopes.get(feature.name)?.dispose();
      for (const { feature, active } of changes) {
        if (!active) { activeFeatures.delete(feature.name); continue; }
        activeFeatures.add(feature.name);
        try {
          const result = feature.start();
          if (result?.catch) result.catch(error => diagnostics.scope('core').error('feature.failed', '功能初始化失败', { name: feature.name, error }));
        } catch (error) { diagnostics.scope('core').error('feature.failed', '功能初始化失败', { name: feature.name, error }); }
      }
    }
    watchHistory(runtime, page, scheduleNavigation);
    runtime.interval(() => reconcile(true), 5000);
    if (settingListenersAvailable) {
      for (const key of settingKeys) {
        const id = GM_addValueChangeListener(key, () => { settingsDirty = true; reconcile(); });
        runtime.own(() => { if (typeof GM_removeValueChangeListener === 'function') GM_removeValueChangeListener(id); });
      }
    }
    runtime.listen(window, 'popstate', scheduleNavigation);
    runtime.listen(window, 'hashchange', scheduleNavigation);
    runtime.listen(window, 'pageshow', () => reconcile(true));
    runtime.listen(window, 'pagehide', event => {
      if (event.persisted) return;
      for (const [name, scope] of featureScopes) if (name !== 'runtime') scope.dispose();
      runtime.dispose();
    });
    reconcile();
  }
  initialize();
})();
