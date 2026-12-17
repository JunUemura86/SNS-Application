/* =========================================================
   SNS風アプリ プロトタイプ（モック）
   - サーバーもデータベースも使わない。データはこのファイルの変数 db にだけ持つ
   - ページを開き直すと、サンプルの状態に戻る
   - 画面は URL の「#」より後ろで切り替える（ハッシュルーティング）

   目次
     1. 決まった値・メッセージ
     2. サンプルデータ
     3. アプリの状態
     4. 小さな道具（要素を作る・文字数・日時）
     5. データの読み書き（本物ではサーバーの API にあたる部分）
     6. 画面の切り替え（ルーター）
     7. 共通の部品（ヘッダー・アイコン・投稿・メニュー・モーダル・トースト）
     8. 各画面（SC-01〜SC-11）
     9. デモ用パネル
    10. 起動
   ========================================================= */
'use strict';

/* ---------- 1. 決まった値・メッセージ ---------- */

const LIMITS = {
  post: 280,          // 投稿の本文（決定）
  comment: 280,       // コメント（たたき台 Q-05）
  displayName: 30,    // 表示名（たたき台 Q-05）
  bio: 160,           // 自己紹介（たたき台 Q-05）
  images: 4,          // 1投稿の画像の枚数（たたき台 Q-06）
  imageMB: 5,         // 投稿の画像 1枚の大きさ
  iconMB: 2,          // アイコン 1枚の大きさ（たたき台 Q-07）
  pageSize: 20,       // 1回に読む件数（たたき台 Q-12）
};
const IMAGE_TYPES = { 'image/jpeg': 'JPEG', 'image/png': 'PNG', 'image/gif': 'GIF', 'image/webp': 'WebP' };
const ICON_TYPES = { 'image/jpeg': 'JPEG', 'image/png': 'PNG', 'image/webp': 'WebP' };

// 画面設計書「10. メッセージの一覧」の文言
const MSG = {
  M01: 'サーバーに接続できませんでした。時間をおいて、もう一度お試しください。',
  M02: 'ログインの有効期限が切れました。もう一度ログインしてください。',
  M03: 'メールアドレスまたはパスワードが正しくありません。',
  M04: 'このメールアドレスは、すでに使われています。',
  M05: 'このユーザーIDは、すでに使われています。',
  M06: (item) => `${item}を入力してください。`,
  M07: (item, max) => `${item}は ${max} 文字以内で入力してください。`,
  M08: 'ユーザーIDは、3〜15文字の半角英小文字・数字・_（アンダーバー）で入力してください。',
  M09: 'パスワードは 8〜72 文字で、英字と数字を両方入れてください。',
  M10: `画像は ${LIMITS.images} 枚まで添付できます。`,
  M11: (mb) => `画像は 1 枚 ${mb}MB までです。`,
  M12: (types) => `この形式のファイルは使えません。${types} の画像を選んでください。`,
  M13: 'この投稿は削除されたか、見つかりません。',
  M14: 'このユーザーは見つかりません。',
  M15: '保存できませんでした。もう一度お試しください。',
  M16: ['投稿を削除しますか？', 'コメントといいねも削除され、元に戻せません。'],
  M17: ['コメントを削除しますか？', '元に戻せません。'],
  M18: (q) => `「${q}」に一致するユーザーは見つかりませんでした。`,
  M19: 'ほかのユーザーの投稿・コメント・プロフィールは変更できません。',
  M20: '本文を入力するか、画像を添付してください。',
  M21: 'パスワード（確認）が一致しません。',
  // メッセージの一覧にない文言（モックを作って気づいたもの。README の「気づいたこと」を参照）
  EMAIL_FORMAT: 'メールアドレスを正しい形（例：name@example.com）で入力してください。',
};

/* ---------- 2. サンプルデータ ---------- */

const MIN = 60 * 1000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;
const NOW = Date.now();

const svgUrl = (svg) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);

// アイコン未設定のときの既定のアイコン（人の形）
const DEFAULT_ICON = svgUrl(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">' +
  '<rect width="100" height="100" fill="#cfd9de"/>' +
  '<circle cx="50" cy="38" r="18" fill="#fff"/>' +
  '<path d="M18 92c4-20 18-30 32-30s28 10 32 30z" fill="#fff"/></svg>'
);

// サンプルのユーザーが「アップロードした」ことにするアイコン（色つきの丸に1文字）
function sampleIcon(char, color) {
  return svgUrl(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="${color}"/>` +
    `<text x="50" y="52" font-size="46" fill="#fff" text-anchor="middle" dominant-baseline="central" font-family="sans-serif" font-weight="bold">${char}</text></svg>`
  );
}

// サンプルの投稿の画像（グラデーションに絵文字と名前）
function sceneImage(emoji, label, c1, c2) {
  return svgUrl(
    '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="500" viewBox="0 0 800 500">' +
    `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs>` +
    '<rect width="800" height="500" fill="url(#g)"/>' +
    `<text x="400" y="230" font-size="150" text-anchor="middle" dominant-baseline="central">${emoji}</text>` +
    `<text x="400" y="420" font-size="38" fill="#fff" text-anchor="middle" font-family="sans-serif" font-weight="bold">${label}</text></svg>`
  );
}
const SCENES = {
  pc: sceneImage('💻', '作業中', '#5b86e5', '#36d1dc'),
  book: sceneImage('📚', '今日の教材', '#f7971e', '#ffd200'),
  cafe: sceneImage('☕', 'カフェ', '#8e6e53', '#d4a373'),
  sakura: sceneImage('🌸', '桜', '#f8a5c2', '#f78fb3'),
  fuji: sceneImage('🗻', '富士山', '#4facfe', '#00c6a7'),
  ramen: sceneImage('🍜', 'ラーメン', '#f12711', '#f5af19'),
  sea: sceneImage('🌊', '海', '#2193b0', '#6dd5ed'),
  cat: sceneImage('🐈', 'ねこ', '#a18cd1', '#fbc2eb'),
  er: sceneImage('🗂️', 'ER図', '#3a7bd5', '#3a6073'),
};

// ユーザー（パスワードは見本なので全員 password1。本物では BCrypt で元に戻せない形にして保存する）
const db = {
  users: [
    { id: 1, userId: 'taro_01', displayName: '山田太郎', email: 'taro@example.com', password: 'password1',
      bio: 'Java と React を勉強中です。\nAI Engineer コースを受講しています。', icon: sampleIcon('山', '#2a7d6f'), createdAt: NOW - 20 * DAY },
    { id: 2, userId: 'hanako', displayName: '佐藤花子', email: 'hanako@example.com', password: 'password1',
      bio: 'デザインが好きです。React で画面を作るのが楽しい！', icon: sampleIcon('花', '#e17055'), createdAt: NOW - 400 * DAY },
    { id: 3, userId: 'yamataro', displayName: 'やまたろう', email: 'yamataro@example.com', password: 'password1',
      bio: 'よろしくお願いします。', icon: sampleIcon('や', '#6c5ce7'), createdAt: NOW - 3 * DAY },
    { id: 4, userId: 'ken_dev', displayName: '鈴木健', email: 'ken@example.com', password: 'password1',
      bio: 'バックエンドエンジニアを目指しています。Spring Boot と PostgreSQL が好き。', icon: sampleIcon('健', '#0984e3'), createdAt: NOW - 90 * DAY },
    { id: 5, userId: 'mika_s', displayName: '高橋美香', email: 'mika@example.com', password: 'password1',
      bio: 'カフェ巡りとプログラミング。', icon: sampleIcon('美', '#fdcb6e'), createdAt: NOW - 60 * DAY },
    { id: 6, userId: 'hajime_99', displayName: 'はじめ', email: 'hajime@example.com', password: 'password1',
      bio: '', icon: null, createdAt: NOW - 1 * HOUR },
  ],
  posts: [],
  comments: [],
  likes: [],    // { userNo, postId }
  follows: [],  // { follower, followee }（follower が followee をフォローしている）
  nextId: { user: 7, post: 1, comment: 1 },
};

// 投稿：[投稿した人, 何分前, 本文, 画像, 編集済みか]
const SAMPLE_POSTS = [
  [1, 3, '今日は Spring Boot の勉強をしました。\nJPA のリレーションがやっと分かってきた！', ['pc', 'book'], false],
  [2, 25, 'React のフックが分かってきた！\nuseEffect の依存配列、大事。', [], true],
  [5, 65, '新しくできたカフェで作業中☕ 電源があって最高。', ['cafe'], false],
  [4, 2 * 60, 'Docker で PostgreSQL を立ち上げた。ポートは 5433 にして、ほかのアプリとぶつからないようにしました。', [], false],
  [3, 3 * 60, 'はじめまして！ やまたろうです。よろしくお願いします。', [], false],
  [1, 5 * 60, 'ER図を書いてみた。テーブルは users・posts・post_images・comments・likes・follows の6つ。', ['er'], false],
  [2, 8 * 60, '週末のおでかけ写真まとめ。', ['sakura', 'fuji', 'ramen'], false],
  [5, 20 * 60, 'ねこと海と、おいしいもの。', ['cat', 'sea', 'cafe', 'ramen'], false],
  [4, 1 * DAY / MIN, 'JWT は「ログインしていることの通行証」。サーバーは覚えていなくていいのがポイント。', [], true],
  [1, 1.2 * DAY / MIN, 'Tailwind CSS、クラス名を覚えるまでが勝負。', [], false],
  [2, 1.5 * DAY / MIN, '配色を考えるのが好き。落ち着いた緑にしてみた。', [], false],
  [3, 2 * DAY / MIN, '今日はなにを勉強しようかな。', [], false],
  [4, 2.5 * DAY / MIN, 'Flyway でテーブルを作るの、手で SQL を流すより安心感がある。', [], false],
  [5, 3 * DAY / MIN, 'https://example.com/ の記事が分かりやすかった（URL は文字として表示されます）', [], false],
  [1, 4 * DAY / MIN, 'Git は「Issue → ブランチ → PR → スカッシュマージ」で進めています。', [], false],
  [2, 5 * DAY / MIN, '雨の日は家でコーディング。', ['pc'], false],
  [4, 6 * DAY / MIN, 'Spring Security の設定、最初はむずかしい…', [], false],
  [5, 7 * DAY / MIN, 'おすすめの技術書があったら教えてください📚', ['book'], false],
  [1, 9 * DAY / MIN, '要件定義書を章ごとに書いています。画面一覧を作るのが楽しい。', [], false],
  [2, 11 * DAY / MIN, 'フォントを変えるだけで、画面の印象が変わる。', [], false],
  [4, 13 * DAY / MIN, 'インデックスを付けたら検索がはやくなった。', [], false],
  [5, 15 * DAY / MIN, '海を見に行きました🌊', ['sea'], false],
  [1, 18 * DAY / MIN, 'AI Engineer コース、はじめました！', [], false],
  [2, 40 * DAY / MIN, 'ひさしぶりの投稿です。', [], false],
  [4, 80 * DAY / MIN, 'ポートフォリオを作り直しています。', [], false],
  [2, 380 * DAY / MIN, '去年の投稿です（日付が「年/月/日」で表示されます）。', ['cat'], false],
];
SAMPLE_POSTS.forEach(([userNo, minutesAgo, body, images, edited]) => {
  const createdAt = NOW - minutesAgo * MIN;
  db.posts.push({
    id: db.nextId.post++, userNo, body,
    images: images.map((key) => SCENES[key]),
    createdAt, updatedAt: edited ? createdAt + 2 * MIN : null,
  });
});

// コメント：[投稿の番号, コメントした人, 何分前, 文章, 編集済みか]
const SAMPLE_COMMENTS = [
  [1, 2, 2, 'おつかれさま！', false],
  [1, 1, 1, 'ありがとう！', true],
  [2, 1, 20, 'わかる、依存配列でハマった…', false],
  [2, 4, 15, '空の配列だと最初の1回だけ動くんですよね。', false],
  [2, 2, 10, 'それです！ ありがとうございます🙏', false],
  [3, 2, 50, 'どこのカフェですか？', false],
  [6, 4, 4 * 60, 'きれいにまとまってますね。', false],
  [7, 5, 7 * 60, 'ラーメンおいしそう！', false],
  [9, 1, 20 * 60, '通行証のたとえ、分かりやすいです。', false],
  [18, 4, 6 * 24 * 60, '「リーダブルコード」がおすすめです。', false],
];
SAMPLE_COMMENTS.forEach(([postId, userNo, minutesAgo, body, edited]) => {
  const createdAt = NOW - minutesAgo * MIN;
  db.comments.push({ id: db.nextId.comment++, postId, userNo, body, createdAt, updatedAt: edited ? createdAt + MIN : null });
});

// いいね：[投稿の番号, いいねした人たち]
[
  [1, [2, 3, 4, 5]], [2, [1, 4]], [3, [2]], [4, [1, 2]], [5, [1, 2, 4, 5]], [6, [2, 4]],
  [7, [1, 3, 4, 5]], [8, [2]], [9, [1, 2, 3]], [11, [5]], [14, [4]], [18, [1, 2]], [22, [2]],
].forEach(([postId, users]) => users.forEach((userNo) => db.likes.push({ userNo, postId })));

// フォロー：[フォローする人, フォローされる人]
[
  [1, 2], [1, 4], [2, 1], [2, 5], [3, 1], [4, 1], [4, 2], [5, 2],
].forEach(([follower, followee]) => db.follows.push({ follower, followee }));

/* ---------- 3. アプリの状態 ---------- */

const state = {
  me: null,                 // ログインしているユーザーの番号（本物では JWT の中に入っている）
  redirect: null,           // ログインしたあとに戻る画面
  loginNotice: null,        // ログイン画面の上に出すお知らせ（M-02）
  limit: LIMITS.pageSize,   // 一覧に表示している件数（「もっと見る」で 20件ずつ増える）
  draft: { text: '', images: [] }, // 投稿欄の書きかけ（画面を描き直しても消えないように）
  draftError: '',           // 投稿欄の入力のまちがい（M-20）
  draftImageError: '',      // 投稿欄の画像のまちがい（M-10〜M-12）
  commentDrafts: {},        // 投稿ごとのコメントの書きかけ
  editingComment: null,     // その場で編集しているコメント { id, text, error }
  modal: null,              // 開いている重ねる画面 { onCancel }
};

// デモ用パネルの設定
const demo = {
  fail: 'none',    // 'none'：ふつう ／ 'network'：つながらない（M-01） ／ 'save'：保存に失敗（M-15）
  expired: false,  // true にすると、次の操作でログインの期限切れ（M-02）
};

/* ---------- 4. 小さな道具 ---------- */

/**
 * HTML の要素を作る。文字は必ず「文字として」入れる（HTML として扱わないので、悪いプログラムを埋め込まれない）
 * 例：h('a', { href: '#/', class: 'logo' }, '◆ SNS風アプリ')
 */
function h(tag, props, ...children) {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(props || {})) {
    if (value == null || value === false) continue;
    if (key === 'class') el.className = value;
    else if (key === 'value') el.value = value;
    else if (key.startsWith('on')) el.addEventListener(key.slice(2).toLowerCase(), value);
    else el.setAttribute(key, value === true ? '' : value);
  }
  for (const child of children.flat(Infinity)) {
    if (child == null || child === false) continue;
    el.append(child instanceof Node ? child : String(child));
  }
  return el;
}

// 文字数を数える（コードポイント1つを1文字。PostgreSQL の VARCHAR と同じ数え方）
const charCount = (s) => [...s].length;

const pad = (n) => String(n).padStart(2, '0');

// 「2026/12/17 14:30」の形
function fullDate(ts) {
  const d = new Date(ts);
  return `${d.getFullYear()}/${pad(d.getMonth() + 1)}/${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

// たった今／○分前／○時間前／12/17／2025/12/17
function relativeDate(ts) {
  const diff = Date.now() - ts;
  if (diff < MIN) return 'たった今';
  if (diff < HOUR) return `${Math.floor(diff / MIN)}分前`;
  if (diff < DAY) return `${Math.floor(diff / HOUR)}時間前`;
  const d = new Date(ts);
  if (d.getFullYear() === new Date().getFullYear()) return `${d.getMonth() + 1}/${d.getDate()}`;
  return `${d.getFullYear()}/${d.getMonth() + 1}/${d.getDate()}`;
}

// 日時の表示（マウスを乗せると「2026/12/17 14:30」）
const timeEl = (ts) => h('time', { datetime: new Date(ts).toISOString(), title: fullDate(ts) }, relativeDate(ts));

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// ファイルを読んで、画面に表示できる形（data URL）にする
function readFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

/* ---------- 5. データの読み書き ---------- */

const userByNo = (no) => db.users.find((u) => u.id === no);
const userByUserId = (userId) => db.users.find((u) => u.userId === userId);
const postById = (id) => db.posts.find((p) => p.id === id);
const me = () => userByNo(state.me);

const likeCount = (postId) => db.likes.filter((l) => l.postId === postId).length;
const likedByMe = (postId) => db.likes.some((l) => l.postId === postId && l.userNo === state.me);
const commentCount = (postId) => db.comments.filter((c) => c.postId === postId).length;
const followingOf = (no) => db.follows.filter((f) => f.follower === no).map((f) => f.followee);
const followersOf = (no) => db.follows.filter((f) => f.followee === no).map((f) => f.follower);
const isFollowing = (from, to) => db.follows.some((f) => f.follower === from && f.followee === to);

// 新しい順（いいね数などは保存せず、表示のたびに数える：たたき台 Q-10）
const newestFirst = (posts) => [...posts].sort((a, b) => b.createdAt - a.createdAt);

/**
 * データを変える操作は、すべてここを通す（本物ではサーバーの API を呼ぶところ）。
 * デモ用パネルの設定に合わせて、期限切れ・接続エラー・保存の失敗を起こす。
 * 失敗したときは何も変えずに false を返す（入力した内容は消さない）。
 */
function callApi(action) {
  if (demo.expired) { expireSession(); return false; }
  if (demo.fail === 'network') { toast(MSG.M01); return false; }
  if (demo.fail === 'save') { toast(MSG.M15); return false; }
  action();
  return true;
}

function toggleLike(postId) {
  const i = db.likes.findIndex((l) => l.postId === postId && l.userNo === state.me);
  if (i >= 0) db.likes.splice(i, 1);
  else db.likes.push({ userNo: state.me, postId });
}

function toggleFollow(targetNo) {
  if (targetNo === state.me) return; // 自分自身はフォローできない
  const i = db.follows.findIndex((f) => f.follower === state.me && f.followee === targetNo);
  if (i >= 0) db.follows.splice(i, 1);
  else db.follows.push({ follower: state.me, followee: targetNo });
}

// 投稿を消すと、画像・コメント・いいねも消える（たたき台 Q-09）
function deletePost(postId) {
  db.posts = db.posts.filter((p) => p.id !== postId);
  db.comments = db.comments.filter((c) => c.postId !== postId);
  db.likes = db.likes.filter((l) => l.postId !== postId);
}

/* ---------- 6. 画面の切り替え（ルーター） ---------- */

const header = document.getElementById('app-header');
const main = document.getElementById('app-main');
const modalRoot = document.getElementById('modal-root');
const toastRoot = document.getElementById('toast-root');

const ROUTES = [
  [/^\/login$/, 'login'],
  [/^\/signup$/, 'signup'],
  [/^\/$/, 'timeline'],
  [/^\/posts\/([^/]+)$/, 'post'],
  [/^\/users\/([^/]+)$/, 'profile'],
  [/^\/users\/([^/]+)\/(following|followers)$/, 'follows'],
  [/^\/search$/, 'search'],
];

function parseHash() {
  const raw = location.hash.replace(/^#/, '') || '/';
  const [path, queryString] = raw.split('?');
  for (const [pattern, name] of ROUTES) {
    const match = path.match(pattern);
    if (match) return { name, params: match.slice(1).map(decodeURIComponent), query: new URLSearchParams(queryString || ''), raw };
  }
  return { name: 'notFound', params: [], query: new URLSearchParams(), raw };
}

// 画面を移る（replace：ブラウザの「戻る」の履歴に残さない）
function go(hash, { replace = false } = {}) {
  if (location.hash === hash || (hash === '#/' && location.hash === '')) { render(); return; }
  if (replace) location.replace(hash);
  else location.hash = hash;
}

function goBack() {
  if (history.length > 1) history.back();
  else go('#/');
}

/**
 * 今の URL に合わせて画面を作り直す。
 * keepScroll：いいねなどで描き直すときは、スクロールの位置をそのままにする
 */
function render({ keepScroll = false } = {}) {
  const route = parseHash();
  const isGuestPage = route.name === 'login' || route.name === 'signup';

  // F00-1 ログインの確認
  if (!state.me && !isGuestPage) {
    state.redirect = route.raw === '/' ? null : '#' + route.raw;
    go('#/login', { replace: true });
    return;
  }
  if (state.me && isGuestPage) { go('#/', { replace: true }); return; }
  if (state.me && demo.expired) { expireSession('#' + route.raw); return; }

  closeMenu();
  const scrollY = window.scrollY;
  document.body.classList.toggle('is-guest', isGuestPage);
  renderHeader(route);

  let content;
  if (!isGuestPage && demo.fail === 'network') {
    // 読み込みもサーバーを呼ぶので、つながらないときは中身を出せない
    toast(MSG.M01);
    content = [h('p', { class: 'empty' }, '⚠ ', MSG.M01)];
  } else {
    switch (route.name) {
      case 'login': content = viewLogin(); break;
      case 'signup': content = viewSignup(); break;
      case 'timeline': content = viewTimeline(route.query); break;
      case 'post': content = viewPostDetail(Number(route.params[0])); break;
      case 'profile': content = viewProfile(route.params[0]); break;
      case 'follows': content = viewFollows(route.params[0], route.params[1]); break;
      case 'search': content = viewSearch(route.query.get('q') || ''); break;
      default: content = [pageHead('ページが見つかりません'), h('p', { class: 'empty' }, 'このページはありません。')];
    }
  }
  main.replaceChildren(...[content].flat(Infinity).filter(Boolean));
  window.scrollTo(0, keepScroll ? scrollY : 0);
}

// いいねなどのあとで描き直す（スクロールの位置はそのまま）
const refresh = () => render({ keepScroll: true });

function login(userNo) {
  state.me = userNo;
  const to = state.redirect || '#/';
  state.redirect = null;
  state.loginNotice = null;
  go(to);
}

// F01-3 ログアウト（本物では localStorage の JWT を捨てる。確認画面は出さない）
function logout() {
  state.me = null;
  state.draft = { text: '', images: [] };
  state.commentDrafts = {};
  state.editingComment = null;
  go('#/login');
}

// ログインの期限切れ（M-02）：ログイン画面に移し、ログインしたら元の画面に戻す
function expireSession(returnTo = location.hash || '#/') {
  demo.expired = false;
  updateDemoPanel();
  dismissModal();
  state.me = null;
  state.redirect = returnTo === '#/' ? null : returnTo;
  state.loginNotice = MSG.M02;
  go('#/login', { replace: true });
}

/* ---------- 7. 共通の部品 ---------- */

// --- 共通ヘッダー ---
function renderHeader(route) {
  if (!state.me) { header.hidden = true; header.replaceChildren(); return; }
  header.hidden = false;
  const user = me();

  const search = h('input', {
    type: 'search', placeholder: 'ユーザーを検索', 'aria-label': 'ユーザーを検索',
    value: route.name === 'search' ? route.query.get('q') || '' : '',
    onkeydown: (e) => {
      if (e.key !== 'Enter') return;
      if (e.isComposing || e.keyCode === 229) return; // 日本語の変換を確定する Enter は無視する
      const q = e.target.value.trim();
      if (q) go('#/search?q=' + encodeURIComponent(q));
    },
  });

  const accountButton = h('button', {
    class: 'account-button', 'aria-label': 'メニューを開く',
    onclick: (e) => {
      e.stopPropagation();
      openMenu(e.currentTarget, [
        { label: 'プロフィール', action: () => go(`#/users/${user.userId}`) },
        { label: 'ログアウト', action: logout },
      ]);
    },
  }, avatar(user, 'sm', false), h('span', { class: 'muted' }, '▼'));

  header.replaceChildren(h('div', { class: 'header-inner' },
    h('a', { href: '#/', class: 'logo' }, '◆ SNS風アプリ'),
    h('div', { class: 'header-search' }, h('label', {}, '🔍', search)),
    accountButton,
  ));
}

// --- アイコン（押すとプロフィールへ） ---
function avatar(user, size = 'md', link = true) {
  const img = h('img', { src: user.icon || DEFAULT_ICON, alt: '' });
  if (!link) return h('span', { class: `avatar avatar-${size}` }, img);
  return h('a', { href: `#/users/${user.userId}`, class: `avatar avatar-${size}`, 'aria-label': `${user.displayName}のプロフィール` }, img);
}

// --- 表示名と @ユーザーID（どちらを押してもプロフィールへ） ---
function userNames(user) {
  return [
    h('a', { href: `#/users/${user.userId}`, class: 'name' }, user.displayName),
    h('a', { href: `#/users/${user.userId}`, class: 'handle' }, '@' + user.userId),
  ];
}

// --- 戻るボタンつきの見出し ---
function pageHead(title, sub) {
  return h('div', { class: 'page-head' },
    h('button', { class: 'icon-button', 'aria-label': '戻る', onclick: goBack }, '←'),
    h('div', {}, h('h1', {}, title), sub && h('div', { class: 'sub' }, sub)),
  );
}

// --- タブ ---
function tabs(items) {
  return h('nav', { class: 'tabs' },
    items.map((t) => h('a', { href: t.href, class: 'tab' + (t.active ? ' active' : '') }, t.label)));
}

const emptyMessage = (text) => h('p', { class: 'empty' }, text);

// --- 「もっと見る」：続きがあるときだけ出す ---
function pagedList(items, renderItem, emptyText) {
  if (items.length === 0) return emptyMessage(emptyText);
  const list = items.slice(0, state.limit).map(renderItem);
  if (items.length > state.limit) {
    list.push(h('div', { class: 'more' },
      h('button', { class: 'btn btn-outline', onclick: () => { state.limit += LIMITS.pageSize; refresh(); } }, 'もっと見る')));
  }
  return h('div', {}, list);
}

// --- 残りの文字数（超えたら赤くマイナス表示） ---
function updateCounter(counterEl, text, max) {
  const rest = max - charCount(text);
  counterEl.textContent = `残り ${rest} 文字`;
  counterEl.classList.toggle('over', rest < 0);
  return rest >= 0;
}

// --- 「…」などの小さなメニュー ---
let openMenuEl = null;
function openMenu(anchor, items) {
  closeMenu();
  const rect = anchor.getBoundingClientRect();
  const menu = h('div', { class: 'menu', role: 'menu' },
    items.map((item) => h('button', {
      class: 'menu-item' + (item.danger ? ' danger' : ''), role: 'menuitem',
      onclick: (e) => { e.stopPropagation(); closeMenu(); item.action(); },
    }, item.label)));
  menu.style.top = rect.bottom + 4 + 'px';
  menu.style.left = rect.right + 'px';
  menu.style.transform = 'translateX(-100%)';
  document.body.append(menu);
  openMenuEl = menu;
}
function closeMenu() {
  if (openMenuEl) { openMenuEl.remove(); openMenuEl = null; }
}
document.addEventListener('click', (e) => { if (openMenuEl && !openMenuEl.contains(e.target)) closeMenu(); });
window.addEventListener('scroll', closeMenu);

// --- 重ねて表示する画面（モーダル） ---
// 背景を押しても閉じない（入力した内容を誤って失わないため）。Esc は「キャンセル」と同じ
function openModal(content, { onCancel, overlayClass = '' } = {}) {
  closeMenu();
  const overlay = h('div', { class: 'overlay ' + overlayClass, role: 'dialog', 'aria-modal': 'true' }, content);
  modalRoot.replaceChildren(overlay);
  state.modal = { onCancel: onCancel || closeModal, overlay };
  return overlay;
}
function closeModal() {
  modalRoot.replaceChildren();
  state.modal = null;
}
// 開いている重ねる画面を「キャンセル」で閉じる（画像の拡大表示の後片付けもここで行われる）
function dismissModal() {
  if (state.modal) state.modal.onCancel();
}
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  if (openMenuEl) { closeMenu(); return; }
  if (state.modal) state.modal.onCancel();
});

// --- SC-11 確認メッセージ ---
function openConfirm([title, message], onConfirm) {
  const cancelButton = h('button', { class: 'btn btn-outline', onclick: closeModal }, 'キャンセル');
  const okButton = h('button', {
    class: 'btn btn-danger',
    onclick: () => {
      okButton.disabled = true; // 二重に送らないように
      closeModal();
      onConfirm();
    },
  }, '削除');
  openModal(h('div', { class: 'modal modal-small' },
    h('h2', {}, title), h('p', {}, message),
    h('div', { class: 'modal-foot' }, cancelButton, okButton)));
  cancelButton.focus(); // 最初は「キャンセル」を選んだ状態（Enter の押し間違いで削除しないため）
}

// --- トースト（画面の下に 5秒だけ出すお知らせ） ---
function toast(message) {
  const el = h('div', { class: 'toast', role: 'alert' }, '⚠ ', message);
  toastRoot.append(el);
  setTimeout(() => el.remove(), 5000);
}

// --- 画像の拡大表示（F03-2） ---
function openLightbox(images, index) {
  let current = index;
  const img = h('img', { src: images[current], alt: '' });
  const show = (i) => { current = (i + images.length) % images.length; img.src = images[current]; };
  const onKey = (e) => {
    if (e.key === 'ArrowLeft') show(current - 1);
    if (e.key === 'ArrowRight') show(current + 1);
  };
  const close = () => { document.removeEventListener('keydown', onKey); closeModal(); };
  document.addEventListener('keydown', onKey);
  const overlay = openModal([
    img,
    h('button', { class: 'lightbox-btn lightbox-close', 'aria-label': '閉じる', onclick: close }, '×'),
    images.length > 1 && h('button', { class: 'lightbox-btn lightbox-prev', 'aria-label': '前の画像', onclick: (e) => { e.stopPropagation(); show(current - 1); } }, '‹'),
    images.length > 1 && h('button', { class: 'lightbox-btn lightbox-next', 'aria-label': '次の画像', onclick: (e) => { e.stopPropagation(); show(current + 1); } }, '›'),
  ], { onCancel: close, overlayClass: 'lightbox' });
  // 拡大表示は入力がないので、背景を押しても閉じてよい
  overlay.addEventListener('click', (e) => { if (e.target === overlay) close(); });
}

// --- 画像の並べ方（1〜4枚） ---
function imageGrid(images) {
  if (!images.length) return null;
  return h('div', { class: `img-grid n${images.length}` },
    images.map((src, i) => h('img', {
      src, alt: `画像 ${i + 1}`,
      onclick: (e) => { e.stopPropagation(); openLightbox(images, i); },
    })));
}

/**
 * 選んだ画像ファイルをチェックして、data URL の配列にする（F03-1）
 * 戻り値：{ added: [...], error: 'メッセージ' }
 */
async function pickImages(files, { already, max, maxMB, types }) {
  const added = [];
  let error = '';
  for (const file of files) {
    if (!types[file.type]) { error = MSG.M12(Object.values(types).join('・')); continue; }
    if (file.size > maxMB * 1024 * 1024) { error = MSG.M11(maxMB); continue; }
    if (already + added.length >= max) { error = MSG.M10; break; }
    added.push(await readFile(file));
  }
  return { added, error };
}

// --- フォローのボタン（自分には出さない） ---
function followButton(user) {
  if (user.id === state.me) return null;
  const onclick = (e) => { e.stopPropagation(); if (callApi(() => toggleFollow(user.id))) refresh(); };
  if (isFollowing(state.me, user.id)) {
    return h('button', { class: 'btn btn-follow-on', onclick },
      h('span', { class: 'label-on' }, 'フォロー中'), h('span', { class: 'label-off' }, 'フォロー解除'));
  }
  return h('button', { class: 'btn btn-primary', onclick }, 'フォローする');
}

// --- 投稿（タイムライン・プロフィール・投稿詳細で共通） ---
function postItem(post, { detail = false } = {}) {
  const user = userByNo(post.userNo);
  const isMine = post.userNo === state.me;

  // 「…」メニュー：自分の投稿だけ
  const menuButton = isMine && h('button', {
    class: 'icon-button', 'aria-label': '投稿のメニュー',
    onclick: (e) => {
      e.stopPropagation();
      openMenu(e.currentTarget, [
        { label: '編集', action: () => openEditPost(post) },
        {
          label: '削除', danger: true,
          action: () => openConfirm(MSG.M16, () => {
            if (!callApi(() => deletePost(post.id))) return;
            if (detail) go('#/'); else refresh();
          }),
        },
      ]);
    },
  }, '…');

  const head = h('div', { class: 'post-head' },
    userNames(user),
    !detail && [h('span', { class: 'muted' }, '·'), timeEl(post.createdAt)],
    post.updatedAt && [h('span', { class: 'muted' }, '·'), h('span', { class: 'muted' }, '編集済み')],
    menuButton,
  );

  const liked = likedByMe(post.id);
  const likes = likeCount(post.id);
  const comments = commentCount(post.id);
  const actions = h('div', { class: 'post-actions' },
    h('button', {
      class: 'action', 'aria-label': `コメント ${comments}件`,
      onclick: (e) => { e.stopPropagation(); if (!detail) go(`#/posts/${post.id}`); },
    }, h('span', { class: 'mark' }, '💬'), comments || ''),
    h('button', {
      class: 'action like' + (liked ? ' liked' : ''), 'aria-pressed': String(liked),
      'aria-label': liked ? `いいねを取り消す（${likes}件）` : `いいねする（${likes}件）`,
      onclick: (e) => { e.stopPropagation(); if (callApi(() => toggleLike(post.id))) refresh(); },
    }, h('span', { class: 'mark' }, liked ? '♥' : '♡'), likes || ''),
  );

  const body = post.body && h('div', { class: 'post-body' }, post.body); // 文字としてそのまま表示

  if (detail) {
    return h('article', { class: 'post post-detail' },
      avatar(user),
      h('div', { class: 'post-main' }, head, body, imageGrid(post.images),
        h('p', { class: 'post-detail-date' }, fullDate(post.createdAt)), actions));
  }
  return h('article', {
    class: 'post clickable',
    // 本文などの何もない場所を押すと投稿詳細へ（リンク・ボタン・画像は除く）
    onclick: (e) => { if (!e.target.closest('a, button, img')) go(`#/posts/${post.id}`); },
  }, avatar(user), h('div', { class: 'post-main' }, head, body, imageGrid(post.images), actions));
}

// --- ユーザーの行（検索結果・フォロー一覧） ---
function userRow(user) {
  const firstLine = (user.bio || '').split('\n')[0];
  return h('div', { class: 'user-row', onclick: (e) => { if (!e.target.closest('a, button')) go(`#/users/${user.userId}`); } },
    avatar(user),
    h('div', { class: 'user-row-main' },
      h('div', {}, h('a', { href: `#/users/${user.userId}`, class: 'name' }, user.displayName)),
      h('div', {}, h('a', { href: `#/users/${user.userId}`, class: 'handle' }, '@' + user.userId)),
      firstLine && h('div', { class: 'bio-line' }, firstLine)),
    followButton(user));
}

// --- 入力欄（ラベル・入力・まちがいのメッセージ） ---
function field(label, input, { prefix, extra } = {}) {
  const wrap = h('div', { class: 'input-wrap' }, prefix && h('span', { class: 'prefix' }, prefix), input, extra);
  const error = h('p', { class: 'field-error' });
  const setError = (message) => {
    error.textContent = message ? '⚠ ' + message : '';
    wrap.classList.toggle('has-error', Boolean(message));
  };
  input.addEventListener('input', () => setError('')); // 直したら消す
  return { el: h('div', { class: 'field' }, h('label', {}, label, wrap), error), setError };
}

// --- パスワード欄（👁 で表示・非表示を切り替える） ---
function passwordInput() {
  const input = h('input', { type: 'password', class: 'text-input', autocomplete: 'current-password' });
  const eye = h('button', {
    type: 'button', class: 'eye', 'aria-label': 'パスワードを表示する',
    onclick: () => {
      const show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      eye.textContent = show ? '🙈' : '👁';
      eye.setAttribute('aria-label', show ? 'パスワードを隠す' : 'パスワードを表示する');
    },
  }, '👁');
  return { input, eye };
}

/* ---------- 8. 各画面 ---------- */

// --- SC-01 ログイン（F01-2） ---
function viewLogin() {
  const email = h('input', { type: 'email', class: 'text-input', autocomplete: 'email' });
  const pw = passwordInput();
  const emailField = field('メールアドレス', email);
  const pwField = field('パスワード', pw.input, { extra: pw.eye });
  const formError = h('p', { class: 'form-error', role: 'alert' });
  const button = h('button', { class: 'btn btn-primary btn-wide', onclick: submit }, 'ログイン');

  async function submit() {
    formError.textContent = '';
    const emailValue = email.value.trim().toLowerCase();
    let ok = true;
    if (!emailValue) { emailField.setError(MSG.M06('メールアドレス')); ok = false; }
    if (!pw.input.value) { pwField.setError(MSG.M06('パスワード')); ok = false; }
    if (!ok) return;

    button.disabled = true;
    button.textContent = '処理中…';
    await sleep(500); // サーバーとのやり取りの代わり
    button.disabled = false;
    button.textContent = 'ログイン';

    if (demo.fail === 'network') { toast(MSG.M01); return; }
    const user = db.users.find((u) => u.email === emailValue && u.password === pw.input.value);
    // どちらがまちがっているかは教えない
    if (!user) { formError.textContent = '⚠ ' + MSG.M03; return; }
    login(user.id);
  }

  // Enter でもログインできる（日本語の変換を確定する Enter は無視する）
  const onEnter = (e) => {
    if (e.key !== 'Enter' || e.isComposing || e.keyCode === 229) return;
    if (!button.disabled) submit();
  };
  email.addEventListener('keydown', onEnter);
  pw.input.addEventListener('keydown', onEnter);

  const notice = state.loginNotice;
  state.loginNotice = null;
  setTimeout(() => email.focus());

  return h('div', { class: 'auth-card' },
    h('div', { class: 'logo' }, '◆ SNS風アプリ'),
    h('h1', {}, 'ログイン'),
    notice && h('div', { class: 'notice', role: 'status' }, 'ℹ ', notice),
    emailField.el, pwField.el,
    formError, button,
    h('p', { class: 'auth-switch' }, h('a', { href: '#/signup', class: 'link-button' }, '新規登録はこちら')),
    h('div', { class: 'demo-hint' },
      'お試し用のアカウント', h('br'),
      'メール：taro@example.com', h('br'),
      'パスワード：password1', h('br'),
      '（hanako@example.com など、ほかのサンプルも同じパスワード）'),
  );
}

// --- SC-02 新規登録（F01-1） ---
function viewSignup() {
  const userId = h('input', { type: 'text', class: 'text-input', autocomplete: 'username', placeholder: 'taro_01' });
  const displayName = h('input', { type: 'text', class: 'text-input', autocomplete: 'nickname' });
  const email = h('input', { type: 'email', class: 'text-input', autocomplete: 'email' });
  const pw = passwordInput();
  const pw2 = passwordInput();
  pw.input.autocomplete = 'new-password';
  pw2.input.autocomplete = 'new-password';

  const f = {
    userId: field('ユーザーID', userId, { prefix: '@' }),
    displayName: field('表示名', displayName),
    email: field('メールアドレス', email),
    pw: field('パスワード', pw.input, { extra: pw.eye }),
    pw2: field('パスワード（確認）', pw2.input, { extra: pw2.eye }),
  };
  const button = h('button', { class: 'btn btn-primary btn-wide', onclick: submit }, '登録する');

  async function submit() {
    const v = {
      userId: userId.value.trim(),
      displayName: displayName.value.trim(),
      email: email.value.trim().toLowerCase(),
      pw: pw.input.value,
      pw2: pw2.input.value,
    };
    // 画面でのチェック（本物ではサーバーでも同じチェックをする）
    const errors = {};
    if (!v.userId) errors.userId = MSG.M06('ユーザーID');
    else if (!/^[a-z0-9_]{3,15}$/.test(v.userId)) errors.userId = MSG.M08;
    if (!v.displayName) errors.displayName = MSG.M06('表示名');
    else if (charCount(v.displayName) > LIMITS.displayName) errors.displayName = MSG.M07('表示名', LIMITS.displayName);
    if (!v.email) errors.email = MSG.M06('メールアドレス');
    else if (charCount(v.email) > 255) errors.email = MSG.M07('メールアドレス', 255);
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email)) errors.email = MSG.EMAIL_FORMAT;
    if (!v.pw) errors.pw = MSG.M06('パスワード');
    else if (v.pw.length < 8 || v.pw.length > 72 || !/[A-Za-z]/.test(v.pw) || !/[0-9]/.test(v.pw)) errors.pw = MSG.M09;
    if (!v.pw2) errors.pw2 = MSG.M06('パスワード（確認）');
    else if (v.pw !== v.pw2) errors.pw2 = MSG.M21;
    Object.keys(f).forEach((key) => f[key].setError(errors[key]));
    if (Object.keys(errors).length) return;

    button.disabled = true;
    button.textContent = '処理中…';
    await sleep(500);
    button.disabled = false;
    button.textContent = '登録する';

    if (demo.fail === 'network') { toast(MSG.M01); return; }
    // ほかの人と同じものは使えない（サーバーで分かるまちがい）
    let dup = false;
    if (userByUserId(v.userId)) { f.userId.setError(MSG.M05); dup = true; }
    if (db.users.some((u) => u.email === v.email)) { f.email.setError(MSG.M04); dup = true; }
    if (dup) return;

    const user = {
      id: db.nextId.user++, userId: v.userId, displayName: v.displayName, email: v.email,
      password: v.pw, bio: '', icon: null, createdAt: Date.now(),
    };
    db.users.push(user);
    login(user.id); // 登録したら、続けてログインする
  }

  setTimeout(() => userId.focus());
  return h('div', { class: 'auth-card' },
    h('div', { class: 'logo' }, '◆ SNS風アプリ'),
    h('h1', {}, '新規登録'),
    f.userId.el,
    h('p', { class: 'note', style: 'margin:-8px 0 12px' }, '3〜15文字の半角英小文字・数字・_。登録したあとは変えられません。'),
    f.displayName.el, f.email.el, f.pw.el,
    h('p', { class: 'note', style: 'margin:-8px 0 12px' }, '8〜72文字で、英字と数字を両方入れてください。'),
    f.pw2.el,
    button,
    h('p', { class: 'auth-switch' }, h('a', { href: '#/login', class: 'link-button' }, 'ログインはこちら')),
  );
}

// --- SC-03 タイムライン（F04-1・F04-2）と投稿欄（F02-1・F03-1） ---
function viewTimeline(query) {
  const tab = query.get('tab') === 'following' ? 'following' : 'all';
  let posts = newestFirst(db.posts);
  if (tab === 'following') {
    const ids = new Set([state.me, ...followingOf(state.me)]); // 自分とフォロー中のユーザー
    posts = posts.filter((p) => ids.has(p.userNo));
  }
  return [
    tabs([
      { label: 'すべて', href: '#/', active: tab === 'all' },
      { label: 'フォロー中', href: '#/?tab=following', active: tab === 'following' },
    ]),
    viewComposer(),
    pagedList(posts, (p) => postItem(p), 'まだ投稿がありません'),
  ];
}

function viewComposer() {
  const draft = state.draft;
  const textarea = h('textarea', { placeholder: 'いまどうしてる？', 'aria-label': '投稿の本文', value: draft.text });
  const counter = h('span', { class: 'counter' });
  const error = h('p', { class: 'field-error' }, state.draftError && '⚠ ' + state.draftError);
  const imageError = h('p', { class: 'field-error' }, state.draftImageError && '⚠ ' + state.draftImageError);
  const submit = h('button', { class: 'btn btn-primary', onclick: post }, '投稿する');

  const update = () => {
    draft.text = textarea.value;
    submit.disabled = !updateCounter(counter, textarea.value, LIMITS.post);
  };
  textarea.addEventListener('input', () => { state.draftError = ''; error.textContent = ''; update(); });
  update();

  const fileInput = h('input', {
    type: 'file', accept: 'image/*', multiple: true, hidden: true,
    onchange: async (e) => {
      const { added, error: message } = await pickImages([...e.target.files], {
        already: draft.images.length, max: LIMITS.images, maxMB: LIMITS.imageMB, types: IMAGE_TYPES,
      });
      draft.images.push(...added);
      state.draftImageError = message;
      if (added.length) state.draftError = '';
      refresh();
    },
  });

  const previews = draft.images.length > 0 && h('div', { class: 'previews' },
    draft.images.map((src, i) => h('div', { class: 'preview' },
      h('img', { src, alt: `選んだ画像 ${i + 1}` }),
      h('button', {
        class: 'preview-remove', 'aria-label': `画像 ${i + 1} を外す`,
        onclick: () => { draft.images.splice(i, 1); state.draftImageError = ''; refresh(); },
      }, '×'))));

  function post() {
    const text = textarea.value.trim();
    if (!text && draft.images.length === 0) {
      state.draftError = MSG.M20;
      error.textContent = '⚠ ' + MSG.M20;
      return;
    }
    if (charCount(text) > LIMITS.post) return;
    submit.disabled = true;
    const ok = callApi(() => {
      db.posts.push({
        id: db.nextId.post++, userNo: state.me, body: text, images: [...draft.images],
        createdAt: Date.now(), updatedAt: null,
      });
    });
    if (!ok) { submit.disabled = false; return; } // 失敗したら、入力はそのまま残す
    state.draft = { text: '', images: [] };
    state.draftError = '';
    state.draftImageError = '';
    refresh();
  }

  return h('div', { class: 'composer' },
    avatar(me()),
    h('div', { class: 'composer-main' },
      textarea, error, previews, imageError,
      h('div', { class: 'composer-bar' },
        h('button', {
          class: 'attach-button', onclick: () => fileInput.click(),
          disabled: draft.images.length >= LIMITS.images,
          title: `画像は ${LIMITS.images} 枚まで（1枚 ${LIMITS.imageMB}MB まで、JPEG・PNG・GIF・WebP）`,
        }, '🖼 画像'),
        fileInput,
        h('span', { class: 'spacer' }),
        counter, submit)));
}

// --- SC-08 投稿の編集（F02-2） ---
function openEditPost(post) {
  if (post.userNo !== state.me) { toast(MSG.M19); return; }
  const textarea = h('textarea', { rows: 5, 'aria-label': '投稿の本文', value: post.body });
  const counter = h('span', { class: 'counter' });
  const error = h('p', { class: 'field-error' });
  const save = h('button', { class: 'btn btn-primary', onclick: onSave }, '保存');
  const update = () => { save.disabled = !updateCounter(counter, textarea.value, LIMITS.post); };
  textarea.addEventListener('input', () => { error.textContent = ''; update(); });
  update();

  function onSave() {
    const text = textarea.value.trim();
    if (!text && post.images.length === 0) { error.textContent = '⚠ ' + MSG.M20; return; }
    if (!postById(post.id)) { closeModal(); toast(MSG.M13); return; }
    const ok = callApi(() => {
      if (text !== post.body) { post.body = text; post.updatedAt = Date.now(); }
    });
    if (!ok) return;
    closeModal();
    refresh();
  }

  openModal(h('div', { class: 'modal' },
    h('div', { class: 'modal-head' },
      h('h2', {}, '投稿を編集'),
      h('button', { class: 'icon-button', 'aria-label': '閉じる', onclick: closeModal }, '×')),
    textarea, error,
    post.images.length > 0 && h('p', { class: 'note' }, '（画像は変更できません）'),
    h('div', { class: 'form-bar' }, counter),
    h('div', { class: 'modal-foot' },
      h('button', { class: 'btn btn-outline', onclick: closeModal }, 'キャンセル'), save)));
  textarea.focus();
}

// --- SC-04 投稿詳細（F04-3）とコメント（F06） ---
function viewPostDetail(postId) {
  const post = postById(postId);
  if (!post) {
    toast(MSG.M13);
    return [pageHead('投稿'), emptyMessage('⚠ ' + MSG.M13)];
  }
  const comments = db.comments.filter((c) => c.postId === post.id).sort((a, b) => a.createdAt - b.createdAt); // 古い順
  return [
    pageHead('投稿'),
    postItem(post, { detail: true }),
    viewCommentForm(post),
    comments.map(commentItem),
  ];
}

function viewCommentForm(post) {
  const textarea = h('textarea', {
    placeholder: 'コメントを書く', 'aria-label': 'コメント', rows: 2,
    value: state.commentDrafts[post.id] || '',
  });
  const counter = h('span', { class: 'counter' });
  const error = h('p', { class: 'field-error' });
  const submit = h('button', { class: 'btn btn-primary', onclick: onSubmit }, 'コメントする');
  const update = () => {
    state.commentDrafts[post.id] = textarea.value;
    submit.disabled = !updateCounter(counter, textarea.value, LIMITS.comment);
  };
  textarea.addEventListener('input', () => { error.textContent = ''; update(); });
  update();

  function onSubmit() {
    const text = textarea.value.trim();
    if (!text) { error.textContent = '⚠ ' + MSG.M06('コメント'); return; }
    submit.disabled = true;
    const ok = callApi(() => {
      db.comments.push({ id: db.nextId.comment++, postId: post.id, userNo: state.me, body: text, createdAt: Date.now(), updatedAt: null });
    });
    if (!ok) { submit.disabled = false; return; }
    delete state.commentDrafts[post.id];
    refresh();
  }

  return h('div', { class: 'comment-form' },
    avatar(me()),
    h('div', { class: 'form-main' }, textarea, error, h('div', { class: 'form-bar' }, counter, submit)));
}

function commentItem(comment) {
  const user = userByNo(comment.userNo);
  const isMine = comment.userNo === state.me;
  const editing = state.editingComment && state.editingComment.id === comment.id;

  const menuButton = isMine && !editing && h('button', {
    class: 'icon-button', 'aria-label': 'コメントのメニュー',
    onclick: (e) => {
      e.stopPropagation();
      openMenu(e.currentTarget, [
        { label: '編集', action: () => { state.editingComment = { id: comment.id, text: comment.body, error: '' }; refresh(); } },
        {
          label: '削除', danger: true,
          action: () => openConfirm(MSG.M17, () => {
            if (callApi(() => { db.comments = db.comments.filter((c) => c.id !== comment.id); })) refresh();
          }),
        },
      ]);
    },
  }, '…');

  const head = h('div', { class: 'post-head' },
    userNames(user), h('span', { class: 'muted' }, '·'), timeEl(comment.createdAt),
    comment.updatedAt && [h('span', { class: 'muted' }, '·'), h('span', { class: 'muted' }, '編集済み')],
    menuButton);

  return h('article', { class: 'post' },
    avatar(user),
    h('div', { class: 'post-main' }, head, editing ? commentEditor(comment) : h('div', { class: 'comment-body' }, comment.body)));
}

// コメントの「編集」：その場で入力欄に変わる（F06-2）
function commentEditor(comment) {
  const edit = state.editingComment;
  const textarea = h('textarea', { rows: 2, 'aria-label': 'コメントを編集', value: edit.text });
  const counter = h('span', { class: 'counter' });
  const error = h('p', { class: 'field-error' }, edit.error && '⚠ ' + edit.error);
  const save = h('button', { class: 'btn btn-primary', onclick: onSave }, '保存');
  const update = () => { edit.text = textarea.value; save.disabled = !updateCounter(counter, textarea.value, LIMITS.comment); };
  textarea.addEventListener('input', () => { edit.error = ''; error.textContent = ''; update(); });
  update();
  setTimeout(() => textarea.focus());

  function onSave() {
    const text = textarea.value.trim();
    if (!text) { edit.error = MSG.M06('コメント'); error.textContent = '⚠ ' + edit.error; return; }
    const ok = callApi(() => {
      if (text !== comment.body) { comment.body = text; comment.updatedAt = Date.now(); }
    });
    if (!ok) return;
    state.editingComment = null;
    refresh();
  }

  return h('div', { class: 'comment-edit' }, textarea, error,
    h('div', { class: 'form-bar' }, counter,
      h('button', { class: 'btn btn-outline', onclick: () => { state.editingComment = null; refresh(); } }, 'キャンセル'),
      save));
}

// --- SC-05 プロフィール（F09-1・F07-1・F07-2） ---
function viewProfile(userId) {
  const user = userByUserId(userId);
  if (!user) {
    toast(MSG.M14);
    return [pageHead('プロフィール'), emptyMessage('⚠ ' + MSG.M14)];
  }
  const isMe = user.id === state.me;
  const posts = newestFirst(db.posts.filter((p) => p.userNo === user.id));
  const since = new Date(user.createdAt);

  return [
    pageHead(user.displayName, `投稿 ${posts.length}件`),
    h('div', { class: 'profile-cover' }),
    h('div', { class: 'profile-info' },
      h('div', { class: 'profile-top' },
        h('span', { class: 'avatar avatar-lg' }, h('img', { src: user.icon || DEFAULT_ICON, alt: '' })),
        isMe ? h('button', { class: 'btn btn-outline', onclick: () => openEditProfile(user) }, 'プロフィールを編集') : followButton(user)),
      h('div', { class: 'profile-name' }, user.displayName),
      h('div', {},
        h('span', { class: 'handle' }, '@' + user.userId),
        !isMe && isFollowing(user.id, state.me) && h('span', { class: 'followed-badge' }, 'フォローされています')),
      user.bio && h('div', { class: 'bio' }, user.bio),
      h('div', { class: 'profile-meta' }, `📅 ${since.getFullYear()}年${since.getMonth() + 1}月から利用しています`),
      h('div', { class: 'follow-counts muted' },
        h('a', { href: `#/users/${user.userId}/following` }, h('b', {}, followingOf(user.id).length), 'フォロー中'),
        h('a', { href: `#/users/${user.userId}/followers` }, h('b', {}, followersOf(user.id).length), 'フォロワー'))),
    h('h2', { class: 'section-title' }, '投稿'),
    pagedList(posts, (p) => postItem(p), 'まだ投稿がありません'),
  ];
}

// --- SC-06 プロフィール編集（F09-2） ---
function openEditProfile(user) {
  if (user.id !== state.me) { toast(MSG.M19); return; }
  let icon = user.icon;
  const iconImg = h('img', { src: icon || DEFAULT_ICON, alt: '' });
  const iconError = h('p', { class: 'field-error' });
  const removeIcon = h('button', {
    class: 'link-button', hidden: !icon,
    onclick: () => { icon = null; iconImg.src = DEFAULT_ICON; removeIcon.hidden = true; iconError.textContent = ''; },
  }, 'アイコンを削除');
  const fileInput = h('input', {
    type: 'file', accept: 'image/*', hidden: true,
    onchange: async (e) => {
      const { added, error } = await pickImages([...e.target.files], { already: 0, max: 1, maxMB: LIMITS.iconMB, types: ICON_TYPES });
      iconError.textContent = error ? '⚠ ' + error : '';
      if (added.length) { icon = added[0]; iconImg.src = icon; removeIcon.hidden = false; }
      e.target.value = '';
    },
  });

  const nameInput = h('input', { type: 'text', class: 'text-input', value: user.displayName });
  const nameField = field('表示名', nameInput);
  const bio = h('textarea', { rows: 4, value: user.bio });
  const bioCounter = h('span', { class: 'counter' });
  const save = h('button', { class: 'btn btn-primary', onclick: onSave }, '保存');
  const update = () => { save.disabled = !updateCounter(bioCounter, bio.value, LIMITS.bio); };
  bio.addEventListener('input', update);
  update();

  function onSave() {
    const name = nameInput.value.trim();
    if (!name) { nameField.setError(MSG.M06('表示名')); return; }
    if (charCount(name) > LIMITS.displayName) { nameField.setError(MSG.M07('表示名', LIMITS.displayName)); return; }
    const bioText = bio.value.trim();
    if (charCount(bioText) > LIMITS.bio) return;
    const ok = callApi(() => { user.icon = icon; user.displayName = name; user.bio = bioText; });
    if (!ok) return;
    closeModal();
    refresh();
  }

  openModal(h('div', { class: 'modal' },
    h('div', { class: 'modal-head' },
      h('h2', {}, 'プロフィールを編集'),
      h('button', { class: 'icon-button', 'aria-label': '閉じる', onclick: closeModal }, '×')),
    h('div', { class: 'icon-edit' },
      h('span', { class: 'avatar avatar-lg', title: '押して画像を選ぶ', onclick: () => fileInput.click() }, iconImg),
      fileInput,
      h('span', { class: 'note' }, `押して画像を選ぶ（${LIMITS.iconMB}MB まで、JPEG・PNG・WebP）`),
      removeIcon, iconError),
    nameField.el,
    h('div', { class: 'field' }, h('label', {}, '自己紹介', bio), h('div', { class: 'form-bar' }, bioCounter)),
    h('div', { class: 'modal-foot' },
      h('button', { class: 'btn btn-outline', onclick: closeModal }, 'キャンセル'), save)));
  nameInput.focus();
}

// --- SC-09・SC-10 フォロー中・フォロワーの一覧（F07-3） ---
function viewFollows(userId, kind) {
  const user = userByUserId(userId);
  if (!user) {
    toast(MSG.M14);
    return [pageHead('フォロー'), emptyMessage('⚠ ' + MSG.M14)];
  }
  // 新しくフォローした順
  const ids = (kind === 'following' ? followingOf(user.id) : followersOf(user.id)).reverse();
  return [
    pageHead(user.displayName, '@' + user.userId),
    tabs([
      { label: 'フォロー中', href: `#/users/${user.userId}/following`, active: kind === 'following' },
      { label: 'フォロワー', href: `#/users/${user.userId}/followers`, active: kind === 'followers' },
    ]),
    pagedList(ids.map(userByNo), userRow,
      kind === 'following' ? 'まだフォローしているユーザーはいません' : 'まだフォロワーはいません'),
  ];
}

// --- SC-07 ユーザー検索結果（F08-1） ---
function viewSearch(rawQuery) {
  const q = rawQuery.trim();
  if (!q) return [pageHead('ユーザー検索'), emptyMessage('ヘッダーの検索窓に、探したいユーザーの名前を入れて Enter を押してください。')];
  const lower = q.toLowerCase();
  // ユーザーID と表示名の両方で、部分一致（たたき台 Q-04）
  const results = db.users
    .filter((u) => u.userId.includes(lower) || u.displayName.toLowerCase().includes(lower))
    .sort((a, b) => a.userId.localeCompare(b.userId));
  return [
    pageHead(`「${q}」の検索結果`, `${results.length}人`),
    pagedList(results, userRow, MSG.M18(q)),
  ];
}

/* ---------- 9. デモ用パネル ---------- */

const demoPanel = document.getElementById('demo-panel');
let expiredButton;

function buildDemoPanel() {
  const radio = (value, label) => h('label', {},
    h('input', {
      type: 'radio', name: 'demo-fail', value, checked: demo.fail === value,
      onchange: () => { demo.fail = value; },
    }), ' ', label);

  expiredButton = h('button', {
    onclick: () => { demo.expired = true; updateDemoPanel(); },
  });

  demoPanel.replaceChildren(
    h('summary', {}, '🛠 デモ操作（モックだけの機能）'),
    h('div', { class: 'demo-body' },
      h('fieldset', {},
        h('legend', {}, 'サーバーの状態'),
        radio('none', 'ふつう'),
        radio('network', 'つながらない（M-01）'),
        radio('save', '保存に失敗する（M-15）')),
      expiredButton,
      h('button', { onclick: () => toast(MSG.M19) }, '他人の投稿を変更しようとする（M-19）'),
      h('button', { onclick: () => go('#/posts/999') }, '削除された投稿を開く（M-13）'),
      h('button', { onclick: () => go('#/users/nobody') }, 'いないユーザーを開く（M-14）'),
      h('button', { onclick: () => location.reload() }, '↺ サンプルの状態に戻す'),
      h('p', { class: 'demo-note' }, '本物のアプリには、このパネルはありません。')),
  );
  updateDemoPanel();
}

function updateDemoPanel() {
  if (!expiredButton) return;
  expiredButton.textContent = demo.expired
    ? '⏳ 次の操作でログインの期限切れになります'
    : 'ログインの期限切れにする（M-02）';
}

/* ---------- 10. 起動 ---------- */

window.addEventListener('hashchange', () => {
  // 画面を移ったら、一覧の件数とコメントの編集をリセットする
  state.limit = LIMITS.pageSize;
  state.editingComment = null;
  dismissModal();
  render();
});

buildDemoPanel();
render();
