# SNS風アプリ 技術スタック

[← 要件定義書に戻る](requirements.md)

## 文書情報

| 項目 | 内容 |
|---|---|
| 文書名 | SNS風アプリ 技術スタック |
| 版 | 1.2 |
| 作成日 | 2026-12-17 |

## 改訂履歴

| 版 | 日付 | 内容 |
|---|---|---|
| 1.0 | 2026-12-17 | 初版を作成。Taskmanagement と同じ技術・同じ版にした |
| 1.1 | 2026-12-17 | ポートを決定（Q-16）：画面 5174・サーバー 8082・DB 5433 |
| 1.2 | 2026-12-21 | JPA を MyBatis に変更。Spring Security と JWT の部品を追加（Q-15 の一部を決定） |

---

**方針：Taskmanagement と同じ技術・同じ版を使う。** ただし、DB の読み書きは JPA ではなく MyBatis を使う。
版の出どころは、Taskmanagement の README.md と docs/tech-stack.md。Taskmanagement にない部品は、入れる前に提案して許可を取る（下の「4. 追加する部品の候補」）。

## 1. システム構成

| 役割 | 使う技術 |
|---|---|
| 画面（フロントエンド） | React（TypeScript）＋ Tailwind CSS |
| サーバー（バックエンド） | Java ＋ Spring Boot |
| データベース | PostgreSQL（開発中は Docker で動かす。AWS に置く場合は RDS） |
| 画像の保存場所 | AWS S3（決定） |

```
ブラウザ（React）       ⇄  サーバー（Spring Boot）  ⇄  データベース（PostgreSQL）
  画面の表示・操作           API（JSON）の受け付け        データの保存
  http://localhost:5174      http://localhost:8082/api    localhost:5433（Docker）
                                    ⇅
                             AWS S3（画像の保存）
```

- ポートの番号は決定（[Q-16](requirements.md#7-未決事項)）。ほかのアプリと同時に動かしてもぶつからない番号にしている（Taskmanagement は 5173・8080・5432、家計簿アプリは 3000・8081）
- ポートは設定ファイルで固定する（画面：`vite.config.ts` の `port: 5174` と `strictPort: true`、サーバー：`server.port=8082`、DB：`docker-compose.yml` の `"5433:5432"`）。決まりの全体は [CLAUDE.md](../CLAUDE.md) の「サーバーの起動とポートのルール」
- Next.js（React 用のフレームワーク）は使わない（Taskmanagement と同じ）
- AWS での置き方は [インフラ構成](infrastructure.md) を参照

## 2. フレームワーク

| 場所 | フレームワーク | 版 | 役割 |
|---|---|---|---|
| バックエンド | Spring Boot | 4.1.2（土台の Spring Framework は 7.0.10） | Java でサーバーを作るためのフレームワーク。API の受け付け、DB との接続、入力のチェックなどをまとめて用意してくれる |
| フロントエンド | React / React DOM | 19.3.1 | 画面を部品（コンポーネント）に分けて作る。言語は TypeScript を使い、型でまちがいを早く見つける |
| スタイリング | Tailwind CSS | 4.3.5 | 見た目を作るための CSS フレームワーク。`className` に直接スタイルを書く |

## 3. 使う道具・部品（Taskmanagement と同じ版）

**フロントエンド**（`frontend/package.json`）

| 種類 | 技術 | 版 | 役割 |
|---|---|---|---|
| 開発の道具 | Vite | 8.3.6 | React の開発用サーバーを動かし、完成版のファイルを作る |
| 開発の道具 | @vitejs/plugin-react | 6.2.1 | Vite で React を使えるようにする |
| 開発の道具 | TypeScript | 7.0.2 | 型のチェックをする（`npm run typecheck`） |
| 部品 | @tailwindcss/vite | 4.3.5 | Vite と Tailwind CSS をつなぐ |
| 部品 | shadcn/ui | ― | ボタン・ダイアログ・お知らせ欄などの部品。ソースを `frontend/src/components/ui` に取り込んで使う |
| 部品 | @base-ui/react | 1.9.0 | shadcn/ui の部品の土台。キーボード操作や読み上げへの対応 |
| 部品 | lucide-react | 1.71.0 | アイコン（ハート・コメント・検索など） |
| 部品 | class-variance-authority・clsx・tailwind-merge・tw-animate-css | 0.7.1・2.1.1・3.7.0・1.4.0 | shadcn/ui の部品の、クラス名の整理と動き |
| 部品 | @fontsource-variable/inter・@fontsource-variable/noto-sans-jp | 5.3.0・5.3.1 | 文字（Inter・Noto Sans JP） |
| テストの道具 | Vitest | 5.1.0 | 画面のプログラムが正しく動くかを確かめる（`npm test`） |
| 書き方のチェック | oxlint | 1.92.0 | プログラムの書き方のまちがいを見つける（`npm run lint`）。警告が1つでもあれば失敗 |

- Taskmanagement で使っていた dnd-kit（ドラッグ＆ドロップ）と react-day-picker（カレンダー）は、このアプリでは使わない

**バックエンド**（`backend/build.gradle`）

| 種類 | 技術 | 版 | 役割 |
|---|---|---|---|
| 開発の道具 | Gradle（Gradle Wrapper） | 9.8.2 | Java のプロジェクトを組み立て、部品を取ってくる（`./gradlew`） |
| 開発の道具 | io.spring.dependency-management | 1.1.7 | 部品の版を、Spring Boot に合うものにそろえる |
| 部品 | Spring Web MVC（組み込みの Apache Tomcat） | Spring Boot 4.1.2 に付属（Tomcat 11.0.27） | API（URL）を受け付ける |
| 部品 | MyBatis（mybatis-spring-boot-starter） | 4.1.0（MyBatis 本体は 3.5.19） | DB へのデータの保存・取得をする。SQL は自分で XML に書く。**Taskmanagement（JPA）とは違う点** |
| 部品 | Spring Security | Spring Boot 4.1.2 に付属 | ログインの確認、パスワードの BCrypt での変換 |
| 部品 | Spring Security OAuth2 Resource Server | Spring Boot 4.1.2 に付属 | JWT を作る・確かめる部品（`JwtEncoder`・`JwtDecoder`）を使う |
| 部品 | Spring Boot Validation | Spring Boot 4.1.2 に付属 | 「1〜280文字」などの入力のルールを、サーバー側でチェックする |
| 部品 | Flyway | 12.4.0 | テーブルを作る・変える SQL をファイルで管理する |
| 部品 | PostgreSQL JDBC Driver | 42.7.14 | Java から PostgreSQL につなぐ |
| テストの道具 | JUnit Jupiter | 6.0.3 | Java のプログラムが正しく動くかを確かめる（`./gradlew test`） |
| 書き方のチェック | Checkstyle | 14.3.0 | Java の書き方のまちがいを見つける。1つでもあれば失敗 |
| 書き方のチェック | Java のコンパイラの警告（`-Xlint:all -Werror`） | Java 25 に付属 | 警告が1つでもあれば失敗にする |

**データベース**（`docker-compose.yml`）

| 種類 | 技術 | 版 | 役割 |
|---|---|---|---|
| データベース | PostgreSQL | 18（Docker のイメージ `postgres:18`、18.6） | データを保存する |
| 開発の道具 | Docker（Docker Desktop） | 29.9.2（Docker Compose v5.6.1） | PostgreSQL を箱（コンテナ）の中で動かす |

## 4. 追加する部品の候補（未決。[Q-15](requirements.md#7-未決事項)）

Taskmanagement にない機能（画像・画面の URL）のために、次の部品が必要になる見込み。**まだ入れない。** 入れる前に提案し、許可を取ってから版を決めて、この表に書く。

| 場所 | 部品の候補 | 必要な理由 |
|---|---|---|
| バックエンド | AWS SDK for Java 2.x（S3） | S3 への画像の保存・削除、署名付き URL の作成（[F03](features/F03_image.md)） |
| フロントエンド | 画面の URL を切り替える部品（React Router など） | `/posts/123`・`/users/taro_01` のように、画面ごとに URL を持つため（Taskmanagement は1画面だったので使っていない） |

## 5. 動作環境

| 項目 | 内容 |
|---|---|
| OS | macOS（開発時：14 Sonoma） |
| ブラウザ | Google Chrome、Safari、Microsoft Edge、Firefox の最新版 |
| Java | Java 25（LTS版＝長期サポート版）。配布元は Eclipse Temurin。開発時の版：25.0.5 |
| Node.js | 開発時の版：v26.13.0（npm 11.20.0） |
| Docker | Docker Desktop。開発時の版：29.9.2 |
| 画面の大きさ | 横幅 1024 ピクセル以上（たたき台。[Q-14](requirements.md#7-未決事項)） |
| AWS | S3 を使う（開発中も）。サーバーを AWS に置くかは未決（[Q-17](requirements.md#7-未決事項)） |

## 6. 起動方法

画面（`frontend`）はまだない。最初に1回だけ、JWT の鍵を作る必要がある（[README](../README.md#セットアップと起動)）。

| 順番 | やること | コマンド | 実行する場所 |
|---|---|---|---|
| 1 | データベースを起動する | `docker compose up -d` | ルート |
| 2 | サーバーを開発用の設定で起動する | `./gradlew bootRun --args='--spring.profiles.active=dev'` | `backend` |
| 3 | 画面を起動する | `npm run dev` | `frontend` |
| 4 | ブラウザで開く | `http://localhost:5174` | － |

- 開発中に S3 を使うための AWS の認証情報（アクセスキーなど）は、パソコンの `~/.aws` か環境変数で渡し、プロジェクトのフォルダには置かない
