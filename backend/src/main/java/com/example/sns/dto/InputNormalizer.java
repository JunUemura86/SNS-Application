package com.example.sns.dto;

import java.util.Locale;

/** 送られてきた文字を、決まった形にそろえる。 */
final class InputNormalizer {

	private InputNormalizer() {
	}

	/** 前後の空白（全角も）と改行を取り除く。 */
	static String strip(String value) {
		return value == null ? null : value.strip();
	}

	/** メールアドレスは大文字・小文字を区別しないので、小文字にそろえる。 */
	static String email(String value) {
		return value == null ? null : value.strip().toLowerCase(Locale.ROOT);
	}
}
