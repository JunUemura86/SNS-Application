package com.example.sns.validation;

import jakarta.validation.Constraint;
import jakarta.validation.ConstraintValidator;
import jakarta.validation.ConstraintValidatorContext;
import jakarta.validation.Payload;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/**
 * 文字数の上限のチェック。絵文字も1文字と数える（コードポイントで数える）。
 * 標準の @Size は絵文字を2文字と数え、PostgreSQL の VARCHAR と数え方がずれるため、自分で作っている。
 */
@Target({ElementType.FIELD, ElementType.PARAMETER})
@Retention(RetentionPolicy.RUNTIME)
@Constraint(validatedBy = MaxCodePoints.Validator.class)
public @interface MaxCodePoints {

	int value();

	String message();

	Class<?>[] groups() default {};

	Class<? extends Payload>[] payload() default {};

	/** チェックの中身。空（null）は @NotBlank に任せる。 */
	class Validator implements ConstraintValidator<MaxCodePoints, String> {

		private int max;

		@Override
		public void initialize(MaxCodePoints annotation) {
			max = annotation.value();
		}

		@Override
		public boolean isValid(String value, ConstraintValidatorContext context) {
			return value == null || value.codePointCount(0, value.length()) <= max;
		}
	}
}
