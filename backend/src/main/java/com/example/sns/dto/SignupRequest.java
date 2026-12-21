package com.example.sns.dto;

import com.example.sns.exception.Messages;
import com.example.sns.validation.MaxCodePoints;
import com.example.sns.validation.ValidPassword;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Pattern;

/** ユーザー登録で送られてくる内容（A-01）。 */
public record SignupRequest(
		@NotBlank(message = Messages.M06_USERNAME)
		@Pattern(regexp = "[a-z0-9_]{3,15}", message = Messages.M08)
		String username,

		@NotBlank(message = Messages.M06_DISPLAY_NAME)
		@MaxCodePoints(value = 30, message = Messages.M07_DISPLAY_NAME)
		String displayName,

		@NotBlank(message = Messages.M06_EMAIL)
		@MaxCodePoints(value = 255, message = Messages.M07_EMAIL)
		@Pattern(regexp = "[^\\s@]+@[^\\s@.]+(\\.[^\\s@.]+)+", message = Messages.M22)
		String email,

		@NotEmpty(message = Messages.M06_PASSWORD)
		@ValidPassword(message = Messages.M09)
		String password) {

	/** 入力のチェックの前に、前後の空白を除き、メールを小文字にそろえる（パスワードは変えない）。 */
	public SignupRequest {
		username = InputNormalizer.strip(username);
		displayName = InputNormalizer.strip(displayName);
		email = InputNormalizer.email(email);
	}

	/** ログにメールアドレスとパスワードが出ないようにする。 */
	@Override
	public String toString() {
		return "SignupRequest[username=" + username + "]";
	}
}
