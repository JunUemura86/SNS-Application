package com.example.sns.dto;

import com.example.sns.exception.Messages;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;

/** ログインで送られてくる内容（A-02）。形のチェックはせず、空かどうかだけを見る。 */
public record LoginRequest(
		@NotBlank(message = Messages.M06_EMAIL) String email,
		@NotEmpty(message = Messages.M06_PASSWORD) String password) {

	/** 登録のときと同じ形にそろえる（パスワードは変えない）。 */
	public LoginRequest {
		email = InputNormalizer.email(email);
	}

	/** ログにメールアドレスとパスワードが出ないようにする。 */
	@Override
	public String toString() {
		return "LoginRequest[]";
	}
}
