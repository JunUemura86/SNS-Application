package com.example.sns.exception;

/** JWT は正しいが、そのユーザーがもういない。もう一度ログインしてもらう。 */
public class UserNotAuthenticatedException extends RuntimeException {

	private static final long serialVersionUID = 1L;

	public UserNotAuthenticatedException() {
		super("JWT のユーザーがいない");
	}
}
