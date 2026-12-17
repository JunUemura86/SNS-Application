# SNS風アプリ ER図

[← 要件定義書に戻る](requirements.md)

## 文書情報

| 項目 | 内容 |
|---|---|
| 文書名 | SNS風アプリ ER図 |
| 版 | 1.0 |
| 作成日 | 2026-12-17 |

## 改訂履歴

| 版 | 日付 | 内容 |
|---|---|---|
| 1.0 | 2026-12-17 | 初版を作成 |

---

ER図（Entity Relationship Diagram）は、データのまとまり（エンティティ）と、そのつながり（リレーション）を表す図。各項目の型や制約は [データベース設計書](database-design.md) を参照。

## 1. データのまとまり（エンティティ）

| まとまり | 保存する内容 | 関係する機能 |
|---|---|---|
| ユーザー（users） | ユーザーID、表示名、メールアドレス、パスワード（元に戻せない形）、自己紹介、アイコン画像の S3 での名前 | F01・F09 |
| 投稿（posts） | 誰の投稿か、本文、編集した日時 | F02・F04 |
| 投稿の画像（post_images） | どの投稿の何枚目か、S3 での名前、形式、大きさ | F03 |
| コメント（comments） | どの投稿へのコメントか、誰のコメントか、文章、編集した日時 | F06 |
| いいね（likes） | 誰が、どの投稿にいいねしたか | F05 |
| フォロー（follows） | 誰が（フォローする人）、誰を（フォローされる人）フォローしたか | F07 |

## 2. DBに保存しないもの

| データ | 理由 |
|---|---|
| いいね数・コメント数・フォロー中の数・フォロワーの数 | 表示のたびに likes・comments・follows の行を数える（たたき台。[Q-10](requirements.md#7-未決事項)）。数を別に保存すると、実際の行の数とずれるおそれがあるため |
| 画像のファイルそのもの | S3 に保存する。DBには S3 での名前（キー）だけを保存する |
| 画像の署名付き URL | 期限つきの一時的な URL なので、表示のたびにサーバーで作る |
| JWT（ログインの通行証） | サーバーは JWT を覚えない（署名を確かめれば誰か分かるため）。画面のブラウザだけが持つ |
| 選んでいるタブ・検索の文字 | 画面の URL で持つ |
| インプレッション数 | このアプリでは数えない・表示しない |

## 3. ER図

```mermaid
erDiagram
    users ||--o{ posts : "投稿する"
    users ||--o{ comments : "コメントする"
    users ||--o{ likes : "いいねする"
    users ||--o{ follows : "フォローする（follower_id）"
    users ||--o{ follows : "フォローされる（followee_id）"
    posts ||--o{ post_images : "画像を持つ（0〜4枚）"
    posts ||--o{ comments : "コメントを持つ"
    posts ||--o{ likes : "いいねされる"

    users {
        BIGINT id PK
        VARCHAR username UK "ユーザーID（@の後ろ）"
        VARCHAR display_name "表示名"
        VARCHAR email UK "メールアドレス"
        VARCHAR password_hash "パスワード（BCrypt）"
        VARCHAR bio "自己紹介"
        VARCHAR icon_key "アイコンの S3 での名前"
        TIMESTAMPTZ created_at
        TIMESTAMPTZ updated_at
    }
    posts {
        BIGINT id PK
        BIGINT user_id FK "投稿した人"
        VARCHAR body "本文（280文字まで）"
        TIMESTAMPTZ edited_at "本文を編集した日時"
        TIMESTAMPTZ created_at
        TIMESTAMPTZ updated_at
    }
    post_images {
        BIGINT id PK
        BIGINT post_id FK "どの投稿の画像か"
        SMALLINT position "何枚目か（0〜3）"
        VARCHAR s3_key UK "S3 での名前"
        VARCHAR content_type "形式"
        INTEGER size_bytes "大きさ"
        TIMESTAMPTZ created_at
    }
    comments {
        BIGINT id PK
        BIGINT post_id FK "どの投稿へのコメントか"
        BIGINT user_id FK "コメントした人"
        VARCHAR body "文章"
        TIMESTAMPTZ edited_at "文章を編集した日時"
        TIMESTAMPTZ created_at
        TIMESTAMPTZ updated_at
    }
    likes {
        BIGINT id PK
        BIGINT user_id FK "いいねした人"
        BIGINT post_id FK "いいねされた投稿"
        TIMESTAMPTZ created_at
    }
    follows {
        BIGINT id PK
        BIGINT follower_id FK "フォローする人"
        BIGINT followee_id FK "フォローされる人"
        TIMESTAMPTZ created_at
    }
```

### 記号の読み方

| 記号 | 意味 | 例 |
|---|---|---|
| `\|\|--o{` | 1対多（片方が1つに対して、もう片方は0個以上） | 1人のユーザーは、0件以上の投稿を持つ |
| PK | 主キー（行を見分ける番号） | id |
| FK | 外部キー（ほかの表の行を指す番号） | posts.user_id は users.id を指す |
| UK | ユニーク（同じ値を2回入れられない） | users.username |

## 4. つながりの説明

| つながり | 種類 | 説明 |
|---|---|---|
| ユーザー → 投稿 | 1対多 | 1人が何件でも投稿できる。投稿は必ず1人のユーザーのもの |
| 投稿 → 画像 | 1対多（0〜4） | 1つの投稿に画像は0〜4枚 |
| 投稿 → コメント | 1対多 | 1つの投稿に何件でもコメントできる |
| ユーザー → コメント | 1対多 | 1人が何件でもコメントできる |
| ユーザー ⇔ 投稿（いいね） | 多対多 | 1人がいくつもの投稿にいいねでき、1つの投稿は何人からもいいねされる。この「多対多」を、間の表 likes で表す |
| ユーザー ⇔ ユーザー（フォロー） | 多対多（自分自身とのつながり） | users 同士のつながりを、間の表 follows で表す。同じ users を「フォローする人（follower_id）」と「フォローされる人（followee_id）」の2本の線で指す |

## 5. 主なデータの取り出し方

| 画面 | 取り出し方 |
|---|---|
| タイムライン（すべて） | posts を created_at の新しい順に 20件。投稿者（users）、画像（post_images）、いいね数・コメント数（likes・comments を数える）、自分がいいねしているか（likes に自分の行があるか）を合わせる |
| タイムライン（フォロー中） | 上と同じ。ただし posts.user_id が「自分」または「follows で follower_id が自分の行の followee_id」のものだけ |
| フォロワーの数 | follows で followee_id がそのユーザーの行を数える |
| フォロー中の数 | follows で follower_id がそのユーザーの行を数える |
| ユーザー検索 | users の username・display_name を部分一致で探す |

## 6. 設計の方針

| 方針 | 理由 |
|---|---|
| 数（いいね数など）は保存せず、毎回数える | データのずれが起きない。学習用で利用者が少ないので、速さも十分（たたき台。[Q-10](requirements.md#7-未決事項)） |
| いいね・フォローは「同じ組み合わせは1行だけ」にする | 2回いいね・2回フォローを、DBでも防ぐため（ユニーク制約） |
| フォローで自分自身を指せないようにする | 自分をフォローできないことを、DBでも防ぐため（CHECK 制約） |
| 投稿を消したら、画像・コメント・いいねも消す | 持ち主のいないデータを残さないため（ON DELETE CASCADE。たたき台。[Q-09](requirements.md#7-未決事項)） |
| 画像は S3 に置き、DB には名前だけ | DB を軽くするため。画像は S3 のほうが安く、たくさん置ける |
| 「編集済み」は edited_at で表す | 本文を直したときだけ日時を入れる。updated_at はほかの理由でも変わることがあるため、分けて持つ |
| 削除は「完全に消す」 | 「削除済み」の印を付けるしくみ（論理削除）は、学習用には複雑なため（たたき台。Q-09） |
| ユーザーの退会は作らない | 対象外のため。今後作るときは、ユーザーを消すと投稿などもまとめて消える決まりにしてある（ON DELETE CASCADE） |
