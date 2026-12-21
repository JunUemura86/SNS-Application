-- 開発用のテストデータ（dev プロファイルのときだけ使う）
-- Flyway が毎回の起動時に、テーブルを作ったあとで実行する。
-- ユーザーが1人もいないときだけ入れるので、何度起動しても増えない。
-- パスワードは、全員 password1（BCrypt で変換した値。開発用の例の値で、本番では使わない）

INSERT INTO users (username, display_name, email, password_hash)
SELECT * FROM (VALUES
    ('taro_01', '山田太郎', 'taro@example.com', '$2y$10$ty//wl.vF.0ib9M.NuJMsuz3ELPWGEpeIgb3AVe1Tbr0iF0BV8cHS'),
    ('hanako', '佐藤花子', 'hanako@example.com', '$2y$10$x2Tw4t24FidYGlffDHBgh.pxx5m8n1yNGLwARSnsV/LM8ouOxUQVu'),
    ('jiro', '鈴木次郎', 'jiro@example.com', '$2y$10$I09B8cr.ZuFFdD78080PKOr/ja6NGVDIM56J45p7yv.3Ytq/DLoAK')
) AS sample (username, display_name, email, password_hash)
WHERE NOT EXISTS (SELECT 1 FROM users);
