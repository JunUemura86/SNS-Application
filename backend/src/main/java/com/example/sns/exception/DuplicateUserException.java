package com.example.sns.exception;

/** ユーザーIDかメールアドレスが、すでに使われている。 */
public class DuplicateUserException extends RuntimeException {

	private static final long serialVersionUID = 1L;

	private final boolean usernameTaken;
	private final boolean emailTaken;

	public DuplicateUserException(boolean usernameTaken, boolean emailTaken) {
		super("ユーザーの重複");
		this.usernameTaken = usernameTaken;
		this.emailTaken = emailTaken;
	}

	public boolean isUsernameTaken() { return usernameTaken; }

	public boolean isEmailTaken() { return emailTaken; }
}
