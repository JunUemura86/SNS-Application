package com.example.sns.exception;

import com.example.sns.dto.ErrorResponse;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.context.request.WebRequest;
import org.springframework.web.servlet.mvc.method.annotation.ResponseEntityExceptionHandler;

/**
 * エラーを、共通の形（ErrorResponse）の JSON にして返す。
 * JWT がないときの 401 は、Controller より手前で起きるので、ApiAuthenticationEntryPoint が返す。
 */
@RestControllerAdvice
public class GlobalExceptionHandler extends ResponseEntityExceptionHandler {

	private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);

	private static final String CHECK_INPUT = "入力内容を確認してください。";

	/** 入力のまちがい（400）。1つの項目には、文言を1つだけ返す。 */
	@Override
	protected ResponseEntity<Object> handleMethodArgumentNotValid(
			MethodArgumentNotValidException ex, HttpHeaders headers, HttpStatusCode status, WebRequest request) {
		List<FieldError> errors = ex.getBindingResult().getFieldErrors().stream()
				.sorted(Comparator.comparingInt(GlobalExceptionHandler::priority))
				.toList();
		Map<String, String> fieldErrors = new LinkedHashMap<>();
		for (FieldError error : errors) {
			fieldErrors.putIfAbsent(error.getField(), error.getDefaultMessage());
		}
		return ResponseEntity.badRequest().body(new ErrorResponse("VALIDATION", CHECK_INPUT, fieldErrors));
	}

	/** 出す文言の優先順：必須 → 文字数 → 形。 */
	private static int priority(FieldError error) {
		return switch (String.valueOf(error.getCode())) {
			case "NotBlank", "NotEmpty" -> 0;
			case "MaxCodePoints" -> 1;
			default -> 2;
		};
	}

	/** JSON の形がおかしい（400）。 */
	@Override
	protected ResponseEntity<Object> handleHttpMessageNotReadable(
			HttpMessageNotReadableException ex, HttpHeaders headers, HttpStatusCode status, WebRequest request) {
		return ResponseEntity.badRequest().body(ErrorResponse.of("BAD_REQUEST", "送られた内容の形が正しくありません。"));
	}

	/** そのほかの Spring のエラー（404・405 など）。状態の番号はそのままで、形だけをそろえる。 */
	@Override
	protected ResponseEntity<Object> handleExceptionInternal(
			Exception ex, Object body, HttpHeaders headers, HttpStatusCode status, WebRequest request) {
		if (status.is5xxServerError()) {
			log.error("サーバーのエラー", ex);
		}
		HttpStatus known = HttpStatus.resolve(status.value());
		String code = known == null ? "ERROR" : known.name();
		return ResponseEntity.status(status).headers(headers)
				.body(ErrorResponse.of(code, "リクエストを処理できませんでした。"));
	}

	@ExceptionHandler(DuplicateUserException.class)
	@ResponseStatus(HttpStatus.CONFLICT)
	ErrorResponse handleDuplicateUser(DuplicateUserException ex) {
		Map<String, String> fieldErrors = new LinkedHashMap<>();
		if (ex.isUsernameTaken()) {
			fieldErrors.put("username", Messages.M05);
		}
		if (ex.isEmailTaken()) {
			fieldErrors.put("email", Messages.M04);
		}
		return new ErrorResponse("CONFLICT", CHECK_INPUT, fieldErrors);
	}

	@ExceptionHandler(LoginFailedException.class)
	@ResponseStatus(HttpStatus.UNAUTHORIZED)
	ErrorResponse handleLoginFailed(LoginFailedException ex) {
		return ErrorResponse.of("M-03", Messages.M03);
	}

	@ExceptionHandler(UserNotAuthenticatedException.class)
	@ResponseStatus(HttpStatus.UNAUTHORIZED)
	ErrorResponse handleUserNotAuthenticated(UserNotAuthenticatedException ex) {
		return ErrorResponse.of("M-02", Messages.M02);
	}

	/** 予想外のエラー（500）。詳しい内容はログだけに残し、返事には出さない。 */
	@ExceptionHandler(Exception.class)
	@ResponseStatus(HttpStatus.INTERNAL_SERVER_ERROR)
	ErrorResponse handleUnexpected(Exception ex) {
		log.error("予想外のエラー", ex);
		return ErrorResponse.of("INTERNAL_ERROR", "サーバーでエラーが起きました。時間をおいて、もう一度お試しください。");
	}
}
