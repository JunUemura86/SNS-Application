package com.example.sns.dto;

/** 登録・ログインに成功したときに返す内容。 */
public record AuthResponse(String token, UserResponse user) {

	/** ログに JWT が出ないようにする。 */
	@Override
	public String toString() {
		return "AuthResponse[user=" + user + "]";
	}
}
