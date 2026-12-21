package com.example.sns.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.catchThrowableOfType;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.BDDMockito.willThrow;

import com.example.sns.dto.SignupRequest;
import com.example.sns.exception.DuplicateUserException;
import com.example.sns.repository.UserRepository;
import com.example.sns.security.JwtTokenProvider;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.security.crypto.password.PasswordEncoder;

/** 本物の DB では起こしにくい「ほぼ同時の登録」を確かめる（リポジトリは偽物にする）。 */
@ExtendWith(MockitoExtension.class)
class AuthServiceTest {

	@Mock
	private UserRepository userRepository;

	@Mock
	private PasswordEncoder passwordEncoder;

	@Mock
	private JwtTokenProvider jwtTokenProvider;

	@InjectMocks
	private AuthService authService;

	@Test
	void 重複の確認のあとに先に登録されても重複のエラーにする() {
		willThrow(new DuplicateKeyException("violates unique constraint \"users_username_key\""))
				.given(userRepository).insert(any());

		DuplicateUserException ex = catchThrowableOfType(DuplicateUserException.class,
				() -> authService.signup(new SignupRequest("taro_01", "太郎", "taro@example.test", "password1")));

		assertThat(ex.isUsernameTaken()).isTrue();
		assertThat(ex.isEmailTaken()).isFalse();
	}
}
