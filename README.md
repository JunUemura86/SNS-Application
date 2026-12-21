# SNS風アプリ

X（旧Twitter）のような、テキストを中心にしたタイムライン形式の SNS です（AI Engineer コースの学習用）。
複数のユーザーが、投稿・いいね・コメント・フォローでやり取りできます。

> **いまは、サーバーの「ユーザー登録・ログイン」までできています。** 画面（`frontend`）と、投稿などの機能はまだありません。

## このアプリの特徴（X との違い）

| 項目 | このアプリ | 理由 |
|---|---|---|
| インプレッション数（表示された回数） | **表示しない** | 数字を気にせず、気軽に投稿できるようにするため |
| リツイート（再投稿・引用） | **作らない** | 投稿が広がりすぎず、落ち着いたやり取りにするため |
| いいね数・コメント数 | 表示する | ほかの人からの反応が分かるようにするため |

## 主な機能

- ユーザー登録・ログイン（JWT 認証）・ログアウト
- テキスト投稿（280文字まで）と画像の添付（4枚まで。AWS S3 に保存）
- 自分の投稿の編集（「編集済み」と表示）・削除
- タイムライン（「すべて」と「フォロー中」のタブ切り替え、20件ずつ「もっと見る」）
- いいね・取り消しと、いいね数の表示
- コメントの投稿・編集・削除と、コメント数の表示
- プロフィール（アイコン・表示名・自己紹介）の表示と編集
- フォロー・フォロー解除と、フォロー中／フォロワーの数と一覧
- ヘッダーの検索窓からのユーザー検索（ユーザー名の部分一致）

機能の全体は [機能一覧](docs/feature-list.md)（F00-1〜F09-2 の24機能）を、機能ごとの詳しい決まりは [機能定義書](docs/features/README.md) を参照してください。

> 数字（画像の枚数・文字数など）のうち、投稿の 280文字以外はたたき台です。[未決事項](docs/requirements.md#7-未決事項)（Q-01〜Q-18。Q-01〜Q-03・Q-16 は決定済み）で決めます。

## 目次

- [利用者と権限](#利用者と権限)
- [画面の一覧](#画面の一覧)
- [データの構成](#データの構成)
- [技術スタック](#技術スタック)
- [システム構成](#システム構成)
- [前提条件](#前提条件)
- [セットアップと起動](#セットアップと起動)
- [ポートのルール](#ポートのルール)
- [設定](#設定)
- [API の一覧](#api-の一覧)
- [ディレクトリ構成](#ディレクトリ構成)
- [Claude Code の設定](#claude-code-の設定)
- [開発の進め方](#開発の進め方)
- [未決事項](#未決事項)
- [ドキュメント](#ドキュメント)

## 利用者と権限

| 利用者 | できること |
|---|---|
| ゲスト（ログインしていない人） | 新規登録・ログインだけ（ほかの画面を開くと、ログイン画面に移る） |
| ログインユーザー | タイムライン・投稿詳細・プロフィール・一覧・検索を見る。投稿・コメント・いいね・フォローをする |
| 本人 | 自分の投稿・コメント・プロフィールの編集・削除（サーバーでも、JWT のユーザーが持ち主かを必ず確かめる） |

ユースケース（UC-01〜UC-17）と共通のルールは [機能定義書の入口](docs/features/README.md) を参照してください。

## 画面の一覧

| ID | 画面 | URL（例） | 内容 |
|---|---|---|---|
| SC-01 | ログイン | `/login` | メールアドレスとパスワードでログインする |
| SC-02 | 新規登録 | `/signup` | ユーザーID・表示名・メールアドレス・パスワードでアカウントを作る |
| SC-03 | タイムライン | `/`（`/?tab=following`） | 投稿欄と、「すべて」「フォロー中」のタブで投稿の一覧 |
| SC-04 | 投稿詳細 | `/posts/123` | 1つの投稿と、コメントの入力欄・一覧 |
| SC-05 | プロフィール | `/users/taro_01` | アイコン・自己紹介・フォローの数とボタン・そのユーザーの投稿 |
| SC-06 | プロフィール編集 | （SC-05 の上に重ねる） | アイコン・表示名・自己紹介を変える |
| SC-07 | ユーザー検索結果 | `/search?q=taro` | 検索に当たったユーザーの一覧 |
| SC-08 | 投稿の編集 | （元の画面の上に重ねる） | 投稿の本文を直す |
| SC-09 | フォロー中の一覧 | `/users/taro_01/following` | そのユーザーがフォローしている人 |
| SC-10 | フォロワーの一覧 | `/users/taro_01/followers` | そのユーザーをフォローしている人 |
| SC-11 | 確認メッセージ | （元の画面の上に重ねる） | 削除の前の確認（ブラウザの `confirm` は使わず、アプリの中に作る） |

画面の枠線図・移り変わり・メッセージ（M-01〜M-22）は [画面設計書](docs/screen-design.md) を参照してください。

## データの構成

| テーブル | 保存する内容 |
|---|---|
| users | ユーザーID・表示名・メールアドレス・パスワード（BCrypt で元に戻せない形）・自己紹介・アイコンの S3 での名前 |
| posts | 誰の投稿か・本文（280文字まで）・編集した日時 |
| post_images | どの投稿の何枚目か（0〜3）・S3 での名前・形式・大きさ |
| comments | どの投稿へのコメントか・誰のコメントか・文章・編集した日時 |
| likes | 誰が・どの投稿にいいねしたか（同じ組み合わせは1回だけ） |
| follows | 誰が・誰をフォローしたか（同じ組み合わせは1回だけ、自分自身は不可） |

- いいね数・コメント数・フォローの数は保存せず、表示のたびに数えます（たたき台）
- 画像のファイルは S3 に置き、DB には S3 での名前だけを保存します

つながりは [ER図](docs/er-diagram.md)、項目の型や制約は [データベース設計書](docs/database-design.md) を参照してください。

## 技術スタック

**Taskmanagement と同じ技術・同じ版**を使います（DB の読み書きだけは、JPA ではなく MyBatis を使います）。

### フロントエンド（画面）

| 種類 | 技術 | 版 |
|---|---|---|
| 言語 | TypeScript | 7.0.2 |
| ライブラリ | React / React DOM | 19.3.1 |
| ビルド・開発サーバー | Vite | 8.3.6 |
| Vite のプラグイン | @vitejs/plugin-react | 6.2.1 |
| スタイリング | Tailwind CSS | 4.3.5 |
| Vite と Tailwind をつなぐ | @tailwindcss/vite | 4.3.5 |
| デザインの部品 | shadcn/ui（@base-ui/react） | 1.9.0 |
| アイコン | lucide-react | 1.71.0 |
| 文字 | @fontsource-variable/inter / @fontsource-variable/noto-sans-jp | 5.3.0 / 5.3.1 |
| テスト | Vitest | 5.1.0 |
| 書き方のチェック（Lint） | oxlint | 1.92.0 |

### バックエンド（サーバー）

| 種類 | 技術 | 版 |
|---|---|---|
| 言語 | Java（Eclipse Temurin） | 25（LTS） |
| フレームワーク | Spring Boot | 4.1.2 |
| フレームワークの土台 | Spring Framework | 7.0.10 |
| Web サーバー（組み込み） | Apache Tomcat | 11.0.27 |
| DB の読み書き | MyBatis（mybatis-spring-boot-starter） | 4.1.0 |
| ログインの確認・JWT | Spring Security（OAuth2 Resource Server を含む） | Spring Boot 4.1.2 に付属 |
| 入力のチェック | Spring Boot Validation | Spring Boot 4.1.2 に付属 |
| テーブルの管理（マイグレーション） | Flyway | 12.4.0 |
| DB への接続（JDBC ドライバー） | PostgreSQL JDBC Driver | 42.7.14 |
| ビルド | Gradle（Gradle Wrapper） | 9.8.2 |
| 依存関係の版の管理 | io.spring.dependency-management | 1.1.7 |
| テスト | JUnit Jupiter | 6.0.3 |
| 書き方のチェック | Checkstyle | 14.3.0 |

### データベース・画像の保存場所

| 種類 | 技術 | 版 |
|---|---|---|
| データベース | PostgreSQL（Docker イメージ `postgres:18`） | 18.6 |
| 画像の保存場所 | AWS S3 | － |

### 追加する部品の候補（未決）

Taskmanagement にない機能のために、次の部品が必要になる見込みです。**まだ入れていません。** 入れる前に相談して決めます（[Q-15](docs/requirements.md#7-未決事項)）。

| 場所 | 部品の候補 | 必要な理由 |
|---|---|---|
| サーバー | AWS SDK for Java 2.x（S3） | 画像の保存・削除、署名付き URL の作成 |
| 画面 | React Router など | 画面ごとに URL を持つため |

### 開発環境（開発時に使っている版）

| 種類 | 技術 | 版 |
|---|---|---|
| OS | macOS | 14（Sonoma） |
| Java の実行環境 | Eclipse Temurin | 25.0.5 |
| Node.js / npm | Node.js / npm | v26.13.0 / 11.20.0 |
| コンテナ | Docker Desktop（Docker Engine / Docker Compose） | 29.9.2 / v5.6.1 |

詳しくは [技術スタック](docs/tech-stack.md) を参照してください。

## システム構成

### ローカル（開発中）

```
ブラウザ（React）          ⇄   サーバー（Spring Boot）    ⇄   データベース（PostgreSQL）
  画面の表示・操作              API（JSON）の受け付け          データの保存（Docker）
                                       ⇅
                                AWS S3（画像の保存）
```

- 画面は、サーバーの API を呼んでデータを読み書きします。API を呼ぶときは、ログインで受け取った JWT を付けます
- 画像はサーバーが S3 に保存し、画面には署名付き URL（1時間だけ見られる URL）を渡します（たたき台）

### AWS に置く場合（前提・未決）

```
利用者 ─HTTPS→ ALB ─→ EC2（Spring Boot）─→ RDS（PostgreSQL）
                            └──（IAM ロール）──→ S3（画像・非公開）
```

- S3 を使うことは決定。サーバーを AWS に置くか（[Q-17](docs/requirements.md#7-未決事項)）は未決です
- 構成図・各サービスの役割・費用の目安（最小構成で月 約63〜112ドル）は [インフラ構成](docs/infrastructure.md) を参照してください
- AWS に何かを作るときは、作る前に費用の目安を確認し、使い終わったら消します

## 前提条件

次のソフトを入れておきます。

| ソフト | 必要な版 | 確かめるコマンド |
|---|---|---|
| Java（Eclipse Temurin） | 25 | `java -version` |
| Node.js | v26 以上（npm 11 以上） | `node -v` / `npm -v` |
| Docker Desktop | 最新版（Docker Compose v2 以上） | `docker --version` / `docker compose version` |
| Git | 最新版 | `git --version` |
| GitHub CLI（gh） | 最新版 | `gh --version` |
| AWS のアカウント | S3 を使うため | － |

- 使えるブラウザ：Google Chrome・Safari・Microsoft Edge・Firefox の最新版（画面の横幅は 1024 ピクセル以上。たたき台）

## セットアップと起動

### 1. 最初に1回だけ行うこと

```bash
git clone https://github.com/JunUemura86/SNS-Application.git
cd SNS-Application

# JWT（ログインの通行証）の署名に使う鍵を作り、backend/.env に書く
echo "JWT_SECRET=$(openssl rand -base64 32)" > backend/.env
```

- `backend/.env` は Git に入りません（見本は [backend/.env.example](backend/.env.example)）。鍵がないと、サーバーは起動しません。鍵を変えると、それまでに発行した JWT は使えなくなります
- S3 を使うための AWS の認証情報は、パソコンの `~/.aws` に置きます（プロジェクトのフォルダには置かない・コミットしない）

### 2. 起動する（毎回）

| 順番 | やること | コマンド | 実行する場所 |
|---|---|---|---|
| 1 | データベースを起動する | `docker compose up -d` | ルート |
| 2 | サーバーを起動する（開発用の設定） | `./gradlew bootRun --args='--spring.profiles.active=dev'` | `backend` |
| 3 | 画面を起動する（まだありません） | `npm run dev` | `frontend` |

開発用の設定で起動すると、ユーザーが1人もいないときだけ、見本のユーザーが入ります（`taro@example.com`・`hanako@example.com`・`jiro@example.com`。パスワードはすべて `password1`）。

動いているかは、ログインの API を呼んで確かめられます。

```bash
curl -X POST http://localhost:8082/api/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"taro@example.com","password":"password1"}'
```

書き方のチェックとテストは、データベースを起動してから、`backend` で `./gradlew check` を実行します。

### 3. 停止する

| 止めるもの | 方法 |
|---|---|
| 画面・サーバー | それぞれのターミナルで `Ctrl + C` |
| データベース | ルートで `docker compose down`（データは残ります） |

## ポートのルール

ほかのアプリと同時に動かしてもぶつからない番号にしています（[Q-16](docs/requirements.md#7-未決事項) で決定）。Taskmanagement は 5173・8080・5432、家計簿アプリは 3000・8081 を使うので、サーバーは 8082 にしています。

| 役割 | ポート | URL |
|---|---|---|
| 画面（Vite） | 5174 | http://localhost:5174 |
| サーバー（Spring Boot） | 8082 | http://localhost:8082/api |
| データベース（PostgreSQL） | 5433 | localhost:5433（Docker。コンテナの中では 5432） |

- ポートは設定ファイルで固定します（起動のコマンドでは指定しません）
- 別のポートでは起動しません。サーバーの CORS で許可するのは 5174 だけで、画面が呼ぶ API の URL も 8082 に決めているためです
- Claude Code のフック（`.claude/hooks/guard-ports.py`）が、5174・8082 以外での起動を止め、そのポートを使っているプロセスを止めてから起動させます。詳しくは [CLAUDE.md](CLAUDE.md) の「サーバーの起動とポートのルール」を参照してください

## 設定

| 項目 | 渡し方 |
|---|---|
| DB の接続情報 | 開発用は `application.properties`（例の値だけ）。AWS 用は環境変数 |
| JWT の署名の鍵 | `backend/.env` か環境変数の `JWT_SECRET`（Git にコミットしない） |
| S3 のバケット名・リージョン | 設定ファイルか環境変数 |
| AWS の認証情報 | ローカルは `~/.aws`、AWS 上は EC2 の IAM ロール（アクセスキーをファイルに書かない） |

- 開発中は `dev` プロファイルで起動し、テストデータ（いまはユーザー3人。投稿などは、機能を作るときに足す）を入れます

## API の一覧

| ID | 方法と URL | 内容 | JWT |
|---|---|---|---|
| A-01 | `POST /api/auth/signup` | ユーザー登録（続けてログインする） | 不要 |
| A-02 | `POST /api/auth/login` | ログイン | 不要 |
| A-03 | `GET /api/auth/me` | ログインしている本人の情報 | 必要 |

送る内容・返す内容・エラーは [API 設計書](docs/api-design.md) を参照してください。

- URL の始まりは `/api`、JSON でやり取りします
- ユーザー登録とログイン以外の API は、`Authorization: Bearer <JWT>` を付けて呼びます

## ディレクトリ構成

いまの構成：

```
SNS-Application/
├── .claude/                          Claude Code の設定（Taskmanagement から転用）
│   ├── settings.json                 フックの登録・許可するコマンド
│   ├── hooks/
│   │   ├── guard-git.py              Git の運用ルールを守らせる
│   │   └── guard-ports.py            サーバーを決められたポートで起動させる
│   └── skills/
│       └── start-servers/SKILL.md    サーバーの起動の手順
├── backend/                          サーバー（Spring Boot）
│   ├── .env.example                  秘密の値の見本（.env にコピーして使う）
│   ├── build.gradle                  使う部品と版
│   ├── config/checkstyle/            Java の書き方のルール
│   └── src/
│       ├── main/java/com/example/sns/
│       │   ├── controller/           API の受け付け
│       │   ├── service/              処理のルール
│       │   ├── repository/           データベースの読み書き（MyBatis）
│       │   ├── entity/               テーブルの1行を入れるクラス
│       │   ├── dto/                  API で送る・返すデータの形
│       │   ├── security/             JWT の発行と確認、認可の決まり
│       │   ├── validation/           自分で作った入力のチェック
│       │   └── exception/            エラーの種類と、返す形
│       ├── main/resources/
│       │   ├── mapper/               SQL（MyBatis の XML）
│       │   └── db/                   テーブルを作る SQL と、開発用のデータ
│       └── test/                     テスト
├── docs/                             設計書
│   ├── api-design.md                 API 設計書
│   ├── requirements.md               要件定義書（入口）
│   ├── feature-list.md               機能一覧
│   ├── features/                     機能定義書（README.md が入口、F01〜F09）
│   ├── screen-design.md              画面設計書
│   ├── er-diagram.md                 ER図
│   ├── database-design.md            データベース設計書
│   ├── non-functional-requirements.md 非機能要件
│   ├── tech-stack.md                 技術スタック
│   └── infrastructure.md             インフラ構成
├── docker-compose.yml                データベース（PostgreSQL）の設定
├── .gitignore                        Git で管理しないファイルの一覧
└── README.md                         このファイル
```

これから作る予定：

```
├── backend/src/main/java/com/example/sns/storage/   S3 への保存・削除
├── frontend/                         画面（React ＋ TypeScript）
└── infra/                            AWS の構成（作ると決めたとき。Terraform）
```

## Claude Code の設定

Taskmanagement の `CLAUDE.md` と `.claude` フォルダ（Git に入れている4ファイル）を転用し、ポートなどをこのアプリに合わせています。

| ファイル | 内容 |
|---|---|
| [CLAUDE.md](CLAUDE.md) | Claude Code が守るルール（Git / GitHub の運用、サーバーの起動とポート） |
| [.claude/settings.json](.claude/settings.json) | 下の2つのフックの登録、docker と gh の PATH の設定、docker の一部のコマンドの許可 |
| [.claude/hooks/guard-git.py](.claude/hooks/guard-git.py) | main ブランチでの commit と push、main 宛ての push、ルールに合わない名前のブランチの作成を止める |
| [.claude/hooks/guard-ports.py](.claude/hooks/guard-ports.py) | 画面とサーバーを決められたポート（5174・8082）以外で起動するのを止め、ポートを使っているプロセスを止めてから起動させる |
| [.claude/skills/start-servers/SKILL.md](.claude/skills/start-servers/SKILL.md) | データベース・サーバー・画面を、決められたポート（5433・8082・5174）で起動する手順 |

- `.claude/settings.local.json`（個人の許可設定）は転用せず、Git にも入れません

## 開発の進め方

すべての変更は、次の流れで行います（main ブランチへの直接のコミット・push はしません）。

1. **Issue を作る**：「目的」「やること」「完了条件」を書く
2. **ブランチを作る**：最新の main から `<種類>/<Issue番号>-<内容>` の名前で作る
   - 種類：`feature`（新しい機能）・`fix`（バグの修正）・`docs`（ドキュメント）・`chore`（設定・依存関係）・`refactor`（コード整理）・`test`（テスト）
   - 例：`feature/12-add-login`、`docs/1-requirements`
3. **コミットする**：日本語で、1行目に何をしたかを簡潔に書く
4. **PR を作る**：本文に `Closes #<Issue番号>` と書く（マージすると Issue が自動で閉じる）
5. **スカッシュマージ**で main に入れ、ブランチを削除する（マージは確認を取ってから）
6. 手元の main を最新にする（`git switch main && git pull`）

- 1つの Issue につき、ブランチと PR を1つずつにします（関係のない作業を混ぜない）
- パスワード・鍵・AWS のアカウント番号・自宅の IP アドレスなどの秘密の値は、コミットしません

作る順番は [要件定義書の「開発の進め方」](docs/requirements.md#6-開発の進め方) を参照してください（未決事項を決める → API 設計 → 準備 → アカウント → 投稿とタイムライン → 画像 → いいね・コメント → プロフィール・フォロー・検索 → 仕上げ → テスト）。

## 未決事項

決まっていないものが 14件あります（18件のうち、Q-01〜Q-03 と Q-16 は決定済み。Q-05 と Q-15 は一部だけ決定）。主なものは次のとおりです。全部は [要件定義書の「未決事項」](docs/requirements.md#7-未決事項) を参照してください。

| No. | 内容 | たたき台 |
|---|---|---|
| Q-04 | ユーザー検索で探す項目 | ユーザーID と表示名の両方 |
| Q-06 | 投稿の画像 | 1投稿 4枚まで、1枚 5MB まで |
| Q-09 | 削除の仕方 | 完全に消す（投稿を消すと画像・コメント・いいねも消える） |
| Q-17 | サーバーを AWS に置くか | 置く場合は ALB ＋ EC2 ＋ RDS |

## ドキュメント

まずは [要件定義書](docs/requirements.md) を読んでください。全体の概要と、各ドキュメントへのリンクがあります。

| ドキュメント | 内容 |
|---|---|
| [要件定義書](docs/requirements.md) | 概要・X との違い・機能の要約・対象外・今後の拡張候補・開発の進め方・未決事項 |
| [機能一覧](docs/feature-list.md) | アプリの機能（F00-1〜F09-2 の24機能） |
| [機能定義書](docs/features/README.md) | ユースケース（UC-01〜UC-17）と共通のルール、機能ごとの定義書（F01〜F09） |
| [画面設計書](docs/screen-design.md) | 画面（SC-01〜SC-11）の構成・移り変わり・メッセージ（M-01〜M-22） |
| [ER図](docs/er-diagram.md) | データのまとまりとつながり |
| [API 設計書](docs/api-design.md) | API の共通のルール・送る内容・返す内容・エラー |
| [データベース設計書](docs/database-design.md) | テーブル定義・制約・インデックス・テストデータ |
| [非機能要件](docs/non-functional-requirements.md) | 性能・信頼性・セキュリティ・使いやすさ・保守性・費用 |
| [技術スタック](docs/tech-stack.md) | システム構成・フレームワーク・部品と版・動作環境 |
| [インフラ構成](docs/infrastructure.md) | AWS（ALB・EC2・RDS・S3）の構成図・ローカル開発の構成・費用の目安 |
