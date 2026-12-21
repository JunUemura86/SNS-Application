package com.example.sns.exception;

/** 画面に出すメッセージ（docs/screen-design.md「メッセージの一覧」の文言）。 */
public final class Messages {

	public static final String M02 = "ログインの有効期限が切れました。もう一度ログインしてください。";
	public static final String M03 = "メールアドレスまたはパスワードが正しくありません。";
	public static final String M04 = "このメールアドレスは、すでに使われています。";
	public static final String M05 = "このユーザーIDは、すでに使われています。";
	public static final String M06_USERNAME = "ユーザーIDを入力してください。";
	public static final String M06_DISPLAY_NAME = "表示名を入力してください。";
	public static final String M06_EMAIL = "メールアドレスを入力してください。";
	public static final String M06_PASSWORD = "パスワードを入力してください。";
	public static final String M07_DISPLAY_NAME = "表示名は 30 文字以内で入力してください。";
	public static final String M07_EMAIL = "メールアドレスは 255 文字以内で入力してください。";
	public static final String M08 = "ユーザーIDは、3〜15文字の半角英小文字・数字・_（アンダーバー）で入力してください。";
	public static final String M09 = "パスワードは 8〜72 文字で、英字と数字を両方入れてください。";
	public static final String M22 = "メールアドレスを正しい形（例：name@example.com）で入力してください。";

	private Messages() {
	}
}
