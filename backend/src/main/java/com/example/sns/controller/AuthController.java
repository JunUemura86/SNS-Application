package com.example.sns.controller;

import com.example.sns.dto.AuthResponse;
import com.example.sns.dto.LoginRequest;
import com.example.sns.dto.SignupRequest;
import com.example.sns.dto.UserResponse;
import com.example.sns.service.AuthService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** 登録・ログインの API の受け付け（docs/api-design.md）。 */
@RestController
@RequestMapping("/api/auth")
public class AuthController {

	private final AuthService authService;

	public AuthController(AuthService authService) {
		this.authService = authService;
	}

	/** A-01：ユーザー登録。登録と同時にログインする。 */
	@PostMapping("/signup")
	@ResponseStatus(HttpStatus.CREATED)
	public AuthResponse signup(@Valid @RequestBody SignupRequest request) {
		return authService.signup(request);
	}

	/** A-02：ログイン。 */
	@PostMapping("/login")
	public AuthResponse login(@Valid @RequestBody LoginRequest request) {
		return authService.login(request);
	}

	/** A-03：ログインしている本人の情報。誰かは、必ず JWT で判断する。 */
	@GetMapping("/me")
	public UserResponse me(@AuthenticationPrincipal Long userId) {
		return authService.findMe(userId);
	}
}
