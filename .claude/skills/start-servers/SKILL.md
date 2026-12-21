---
name: start-servers
description: このアプリのデータベース（5433）・サーバー（Spring Boot、8082）・画面（Vite、5174）を、決められたポートで起動する手順。動作確認・画面の確認・「サーバーを起動して」「画面を開けるようにして」と言われたとき、またはサーバーや画面を起動・再起動する前に必ず使う。ポートが使われていたら、そのプロセスを止めて同じポートで起動する（別のポートでは起動しない）。
---

# サーバーの起動（決められたポートで起動する）

## 決められたポート

| 役割 | ポート | 起動のコマンド | 実行する場所 |
|---|---|---|---|
| データベース（PostgreSQL） | 5433 | `docker compose up -d` | ルート |
| サーバー（Spring Boot） | 8082 | `./gradlew bootRun --args='--spring.profiles.active=dev'` | `backend` |
| 画面（Vite） | 5174 | `npm run dev` | `frontend` |

ほかのアプリと同時に動かしてもぶつからない番号にしている。Taskmanagement は 5173・8080・5432、家計簿アプリ（Household_Finances）は 3000・8081 を使う。
データベースは、パソコン側の 5433 をコンテナの中の 5432 につないでいる（`docker-compose.yml` の `"5433:5432"`）。

**別のポートでは、一時的にでも起動しない。**
サーバーの CORS で許可しているのは 5174 だけで、画面が呼ぶ API の URL も `http://localhost:8082/api` に決めている。
別のポートで起動すると、画面がデータを取れず、正しく動かない。

## 起動の手順

ユーザーは初心者なので、各コマンドを実行する前に、何をするかを短く日本語で説明する。
会話が終わっても止まらないように、画面とサーバーは `nohup … &` と `disown` で起動する。

### 1. データベース（5433）

```
lsof -nP -iTCP:5433 -sTCP:LISTEN
docker compose ps
```

- このアプリの `db` コンテナが `Up` なら、もう動いているので何もしない（Taskmanagement のコンテナ `taskmanagement-db-1` とは別のもの）。
- 何も動いていなければ、ルートで `docker compose up -d` を実行する。
- **5433 を Docker 以外のプロセスが使っていたら、止めずにユーザーに相談する**（パソコンに入っている別の PostgreSQL などの可能性があり、勝手に止めると困ることがあるため）。
- `docker` が見つからないときは、Docker Desktop が起動しているか確かめる。PATH は SessionStart フックが足している（`~/.docker/bin`）。

### 2. サーバー（8082）

`backend` フォルダで、**バックグラウンド**で起動する。

```
./gradlew bootRun --args='--spring.profiles.active=dev'
```

- ポートを指定するオプション（`--server.port=…`、`SERVER_PORT=…`）は付けない。ポートは `application.properties` の `server.port=8082` で決めている。
- `backend/.env` に `JWT_SECRET` がないと、起動が止まる。作り方は README の「最初に1回だけ行うこと」を参照。鍵の値は表示しない。
- 8082 が使われていたら、PreToolUse フック（`.claude/hooks/guard-ports.py`）が、使っているプロセスを起動の直前に自動で止める。止めたプロセスの名前と番号が表示されるので、ユーザーに伝える。

### 3. 画面（5174）

`frontend` フォルダで、**バックグラウンド**で起動する。

```
npm run dev
```

- `--port` は付けない。`vite.config.ts` で `port: 5174` と `strictPort: true` にしてあるので、5174 が使えないときは別の番号に逃げずに止まる。
- 5174 が使われていたら、8082 と同じく、フックが自動で止める。

### 4. 起動の確認

サーバーは起動に数十秒かかるので、8082 で待ち受けるまで待ってから確かめる。

```
for i in $(seq 1 60); do lsof -nP -iTCP:8082 -sTCP:LISTEN >/dev/null && break; sleep 2; done
curl -s -o /dev/null -w "API %{http_code}\n" -X POST -H 'Content-Type: application/json' -d '{}' localhost:8082/api/auth/login
curl -s -o /dev/null -w "画面 %{http_code}\n" http://127.0.0.1:5174/
```

- ログインの API を、わざと空の内容で呼んでいる。`400`（入力のまちがい）が返れば、サーバーは正しく動いている。`000` のときは、つながっていない。
- 画面（`frontend`）は、まだ作っていない。作るまでは、API だけを確かめる。
- 画面が `200` で、API が `400` なら、ユーザーに http://localhost:5174 を開いてもらう。
- 失敗したら、バックグラウンドの出力ファイルを読んで原因を伝える。別のポートで起動し直すことはしない。

## ポートが使われていたときに、自分で止める場合

フックが止められなかったときや、起動する前に止めておきたいときは、次の順で行う。

```
lsof -nP -iTCP:8082 -sTCP:LISTEN     # 何が使っているか確かめる（5174 も同じ）
kill <PID>                           # 普通に止める
kill -9 <PID>                        # 数秒たっても残っていたら、強制的に止める
```

止めたら、**同じポートで**起動し直す。止めたプロセスの名前と番号は、ユーザーに伝える。
5173・8080 は Taskmanagement、3000・8081 は家計簿アプリが使っているので、このアプリのために止めない。

## やってはいけないこと

- `npm run dev -- --port 5173` のように、別のポートで起動すること
- `--server.port=8080` や `SERVER_PORT=9090` を付けて起動すること
- `vite.config.ts` の `port`・`strictPort` や、サーバーの CORS の設定を変えて、別のポートに合わせること
- 5433 を使っている Docker 以外のプロセスを、相談せずに止めること
