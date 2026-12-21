package com.example.sns.dto;

import java.util.Map;

/**
 * エラーのときに返す内容（全 API で共通の形）。
 *
 * @param code        エラーの種類
 * @param message     全体のメッセージ
 * @param fieldErrors 入力欄ごとのメッセージ（項目名 → 文言）。なければ空
 */
public record ErrorResponse(String code, String message, Map<String, String> fieldErrors) {

	public static ErrorResponse of(String code, String message) {
		return new ErrorResponse(code, message, Map.of());
	}
}
