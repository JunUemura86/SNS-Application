package com.example.sns.dto;

import com.example.sns.entity.User;

/** 画面に返すユーザーの情報。メールアドレスとパスワードのハッシュは入れない。 */
public record UserResponse(long id, String username, String displayName) {

	public static UserResponse from(User user) {
		return new UserResponse(user.getId(), user.getUsername(), user.getDisplayName());
	}
}
