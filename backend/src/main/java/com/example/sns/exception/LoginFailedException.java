package com.example.sns.exception;

/** ログインの失敗。メールアドレスとパスワードのどちらがちがうかは、区別しない。 */
public class LoginFailedException extends RuntimeException {

	private static final long serialVersionUID = 1L;

	public LoginFailedException() {
		super("ログインの失敗");
	}
}
