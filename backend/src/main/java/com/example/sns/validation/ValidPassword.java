package com.example.sns.validation;

import jakarta.validation.Constraint;
import jakarta.validation.ConstraintValidator;
import jakarta.validation.ConstraintValidatorContext;
import jakarta.validation.Payload;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;
import java.nio.charset.StandardCharsets;
import java.util.regex.Pattern;

/** パスワードの決まり：8〜72文字、英字と数字を両方含む、UTF-8 で 72バイトまで。 */
@Target({ElementType.FIELD, ElementType.PARAMETER})
@Retention(RetentionPolicy.RUNTIME)
@Constraint(validatedBy = ValidPassword.Validator.class)
public @interface ValidPassword {

	String message();

	Class<?>[] groups() default {};

	Class<? extends Payload>[] payload() default {};

	/** チェックの中身。空（null）は @NotEmpty に任せる。 */
	class Validator implements ConstraintValidator<ValidPassword, String> {

		private static final int MIN_LENGTH = 8;
		/** BCrypt で扱える長さの上限。文字数ではなくバイト数（日本語は1文字3バイト）。 */
		private static final int MAX_BYTES = 72;
		private static final Pattern LETTER = Pattern.compile("[A-Za-z]");
		private static final Pattern DIGIT = Pattern.compile("[0-9]");

		@Override
		public boolean isValid(String value, ConstraintValidatorContext context) {
			if (value == null) {
				return true;
			}
			// 1文字は1バイト以上なので、72バイト以内なら、必ず72文字以内になる
			return value.codePointCount(0, value.length()) >= MIN_LENGTH
					&& value.getBytes(StandardCharsets.UTF_8).length <= MAX_BYTES
					&& LETTER.matcher(value).find()
					&& DIGIT.matcher(value).find();
		}
	}
}
