# SNS風アプリ データベース設計書

[← 要件定義書に戻る](requirements.md)

## 文書情報

| 項目 | 内容 |
|---|---|
| 文書名 | SNS風アプリ データベース設計書 |
| 版 | 1.0 |
| 作成日 | 2026-12-17 |

## 改訂履歴

| 版 | 日付 | 内容 |
|---|---|---|
| 1.0 | 2026-12-17 | 初版を作成 |

---

テーブルのつながりは [ER図](er-diagram.md) を参照。文字数などの値は、いまはたたき台（[未決事項](requirements.md#7-未決事項)）で、決まったら直す。

## 1. 共通のルール

**型**

PostgreSQL で使う型は次のとおり。

| 型 | 入れるもの | 例 |
|---|---|---|
| BIGINT | 大きな整数（ID に使う） | `1` |
| INTEGER | 整数 | `204800` |
| SMALLINT | 小さな整数 | `0` |
| VARCHAR(n) | n文字までの文字 | `taro_01` |
| TIMESTAMPTZ | 日時（時差の情報つき） | `2026-12-17 05:30:00+00` |

**その他のルール**

| 項目 | ルール |
|---|---|
| ID | `GENERATED ALWAYS AS IDENTITY` で自動で採番する。一度使った番号は、削除後も再利用しない |
| 作成日時・更新日時 | TIMESTAMPTZ 型で保存する。DBの中では世界標準時（UTC）で保存され、画面で日本時間に直して表示する |
| 更新日時の更新 | 内容を変更したときに、プログラムで現在の日時に更新する |
| 入力のチェック | 文字数などのルールは、画面・サーバー・DBの3か所でチェックする。DBでは CHECK 制約（決まった値以外を入れられないようにするしくみ）を使う |
| 外部キー | 指す先の行が消えたら、一緒に消す（`ON DELETE CASCADE`）。持ち主のいないデータを残さないため |
| テーブルの作り方 | テーブルを作る SQL は Flyway のファイル（`V1__create_users.sql` など。機能を作るときに、使うテーブルを足す）に書き、サーバーの起動時に自動で実行する |
| 秘密の値 | パスワードはそのまま保存しない（BCrypt で元に戻せない形にする）。DBの接続パスワードは設定ファイルに直接書かず、環境変数で渡す |

## 2. ユーザー表（users）

| 項目名 | 日本語名 | 型 | 必須 | 初期値 | 制約・説明 |
|---|---|---|---|---|---|
| id | ID | BIGINT | ○ | 自動で採番 | 主キー |
| username | ユーザーID | VARCHAR(15) | ○ | | ユニーク。3〜15文字、半角英小文字・数字・`_` だけ（CHECK：`username ~ '^[a-z0-9_]{3,15}$'`）。登録後は変えない |
| display_name | 表示名 | VARCHAR(30) | ○ | | 1〜30文字 |
| email | メールアドレス | VARCHAR(255) | ○ | | ユニーク。小文字にそろえて保存する |
| password_hash | パスワード | VARCHAR(60) | ○ | | BCrypt で変換した値（60文字）。元のパスワードは保存しない |
| bio | 自己紹介 | VARCHAR(160) | ○ | `''`（空） | 0〜160文字 |
| icon_key | アイコンの S3 での名前 | VARCHAR(255) | | なし | 未設定なら空（NULL）。画面では既定のアイコンを表示する |
| created_at | 作成日時（登録日時） | TIMESTAMPTZ | ○ | 現在の日時 | プロフィールの「○年○月から利用しています」に使う |
| updated_at | 更新日時 | TIMESTAMPTZ | ○ | 現在の日時 | プロフィールを編集したときに更新する |

## 3. 投稿表（posts）

| 項目名 | 日本語名 | 型 | 必須 | 初期値 | 制約・説明 |
|---|---|---|---|---|---|
| id | ID | BIGINT | ○ | 自動で採番 | 主キー |
| user_id | 投稿した人 | BIGINT | ○ | | 外部キー（users の id）。`ON DELETE CASCADE` |
| body | 本文 | VARCHAR(280) | ○ | `''`（空） | 0〜280文字（**280文字は決定**）。画像がないときは1文字以上必要（画像の枚数と合わせて見るので、プログラムでチェックする） |
| edited_at | 編集日時 | TIMESTAMPTZ | | なし | 本文を編集したときだけ入れる。空（NULL）なら「編集済み」を出さない |
| created_at | 投稿日時 | TIMESTAMPTZ | ○ | 現在の日時 | タイムラインの並び順に使う |
| updated_at | 更新日時 | TIMESTAMPTZ | ○ | 現在の日時 | 本文を編集したときに更新する |

## 4. 投稿の画像表（post_images）

| 項目名 | 日本語名 | 型 | 必須 | 初期値 | 制約・説明 |
|---|---|---|---|---|---|
| id | ID | BIGINT | ○ | 自動で採番 | 主キー |
| post_id | 投稿ID | BIGINT | ○ | | 外部キー（posts の id）。`ON DELETE CASCADE` |
| position | 並び順 | SMALLINT | ○ | | 0〜3（CHECK）。同じ投稿の中でユニーク（`UNIQUE (post_id, position)`）。これで1投稿4枚までを DB でも守る |
| s3_key | S3 での名前 | VARCHAR(255) | ○ | | ユニーク。例：`posts/2026/12/550e8400-e29b-41d4-a716-446655440000.jpg` |
| content_type | 形式 | VARCHAR(50) | ○ | | `image/jpeg`・`image/png`・`image/gif`・`image/webp` のどれか（CHECK） |
| size_bytes | 大きさ（バイト） | INTEGER | ○ | | 1〜5,242,880（5MB）（CHECK） |
| created_at | 作成日時 | TIMESTAMPTZ | ○ | 現在の日時 | |

- 画像は投稿のあとで変えないので、updated_at は持たない

## 5. コメント表（comments）

| 項目名 | 日本語名 | 型 | 必須 | 初期値 | 制約・説明 |
|---|---|---|---|---|---|
| id | ID | BIGINT | ○ | 自動で採番 | 主キー |
| post_id | 投稿ID | BIGINT | ○ | | 外部キー（posts の id）。`ON DELETE CASCADE` |
| user_id | コメントした人 | BIGINT | ○ | | 外部キー（users の id）。`ON DELETE CASCADE` |
| body | 文章 | VARCHAR(280) | ○ | | 1〜280文字（CHECK：`char_length(body) >= 1`） |
| edited_at | 編集日時 | TIMESTAMPTZ | | なし | 文章を編集したときだけ入れる |
| created_at | 作成日時 | TIMESTAMPTZ | ○ | 現在の日時 | 投稿詳細の並び順に使う |
| updated_at | 更新日時 | TIMESTAMPTZ | ○ | 現在の日時 | 文章を編集したときに更新する |

## 6. いいね表（likes）

| 項目名 | 日本語名 | 型 | 必須 | 初期値 | 制約・説明 |
|---|---|---|---|---|---|
| id | ID | BIGINT | ○ | 自動で採番 | 主キー |
| user_id | いいねした人 | BIGINT | ○ | | 外部キー（users の id）。`ON DELETE CASCADE` |
| post_id | いいねされた投稿 | BIGINT | ○ | | 外部キー（posts の id）。`ON DELETE CASCADE` |
| created_at | いいねした日時 | TIMESTAMPTZ | ○ | 現在の日時 | |

- 同じ人が同じ投稿に2回いいねできないように、`UNIQUE (user_id, post_id)` を付ける
- 取り消しは行を削除する。いいねは変更しないので、updated_at は持たない

## 7. フォロー表（follows）

| 項目名 | 日本語名 | 型 | 必須 | 初期値 | 制約・説明 |
|---|---|---|---|---|---|
| id | ID | BIGINT | ○ | 自動で採番 | 主キー |
| follower_id | フォローする人 | BIGINT | ○ | | 外部キー（users の id）。`ON DELETE CASCADE` |
| followee_id | フォローされる人 | BIGINT | ○ | | 外部キー（users の id）。`ON DELETE CASCADE` |
| created_at | フォローした日時 | TIMESTAMPTZ | ○ | 現在の日時 | 一覧の並び順に使う |

- 同じ人を2回フォローできないように、`UNIQUE (follower_id, followee_id)` を付ける
- 自分自身をフォローできないように、`CHECK (follower_id <> followee_id)` を付ける
- 解除は行を削除する。updated_at は持たない

## 8. インデックス（探すのを速くするしくみ）

主キーとユニーク制約には、PostgreSQL が自動でインデックスを作る。それ以外に、次のインデックスを作る。

| テーブル | インデックス | 使う場面 |
|---|---|---|
| posts | `(created_at DESC, id DESC)` | タイムライン（すべて）を新しい順に読む |
| posts | `(user_id, created_at DESC)` | タイムライン（フォロー中）、プロフィールの投稿 |
| comments | `(post_id, created_at)` | 投稿詳細のコメント一覧、コメント数 |
| likes | `(post_id)` | いいね数を数える（`UNIQUE (user_id, post_id)` は user_id が先なので、post_id だけで探すときに使えない） |
| follows | `(followee_id)` | フォロワーの数・一覧（`UNIQUE (follower_id, followee_id)` は follower_id が先なので、followee_id だけで探すときに使えない） |

- ユーザー検索（部分一致）は、利用者が少ないうちはインデックスなしで探す。遅くなったら pg_trgm（部分一致を速くする PostgreSQL の追加機能）のインデックスを検討する

## 9. DBでのチェック（制約）の一覧

| テーブル | 制約 | 内容 |
|---|---|---|
| users | UNIQUE (username) | ユーザーIDの重複を防ぐ |
| users | UNIQUE (email) | メールアドレスの重複を防ぐ |
| users | CHECK (username の形) | 3〜15文字、半角英小文字・数字・`_` |
| users | CHECK (char_length(display_name) >= 1) | 表示名を空にしない |
| post_images | UNIQUE (post_id, position) ／ CHECK (position BETWEEN 0 AND 3) | 1投稿4枚まで |
| post_images | UNIQUE (s3_key) | 同じ画像ファイルを2つの行で指さない |
| post_images | CHECK (content_type) ／ CHECK (size_bytes) | 形式と大きさ |
| comments | CHECK (char_length(body) >= 1) | 空のコメントを防ぐ |
| likes | UNIQUE (user_id, post_id) | 2回いいねを防ぐ |
| follows | UNIQUE (follower_id, followee_id) | 2回フォローを防ぐ |
| follows | CHECK (follower_id <> followee_id) | 自分自身のフォローを防ぐ |

- 文字数の上限は VARCHAR(n) で DB が守る

## 10. 開発用のテストデータ

開発用の設定（dev プロファイル）で起動したときだけ、動作確認用のデータを入れる（Taskmanagement と同じやり方）。

| データ | 内容 |
|---|---|
| ユーザー | 3人（例：`taro_01`・`hanako`・`jiro`）。パスワードは開発用の例の値で、README には書くが本番では使わない |
| 投稿 | 1人あたり数件（画像なし） |
| いいね・コメント・フォロー | 数件ずつ（「フォロー中」タブと数の表示を確かめられるように） |
