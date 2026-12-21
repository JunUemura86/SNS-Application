-- ユーザー表を作る（docs/database-design.md「2. ユーザー表」に合わせる）
-- UNIQUE の名前は、どちらが重複したかをプログラムで見分けるために使う（AuthService）

CREATE TABLE users (
    id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    username      VARCHAR(15)  NOT NULL CONSTRAINT users_username_key UNIQUE
                               CHECK (username ~ '^[a-z0-9_]{3,15}$'),
    display_name  VARCHAR(30)  NOT NULL CHECK (char_length(display_name) >= 1),
    email         VARCHAR(255) NOT NULL CONSTRAINT users_email_key UNIQUE,
    password_hash VARCHAR(60)  NOT NULL,
    bio           VARCHAR(160) NOT NULL DEFAULT '',
    icon_key      VARCHAR(255),
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at    TIMESTAMPTZ  NOT NULL DEFAULT now()
);
