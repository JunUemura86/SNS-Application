package com.example.sns.service;

import com.example.sns.dto.AuthResponse;
import com.example.sns.dto.LoginRequest;
import com.example.sns.dto.SignupRequest;
import com.example.sns.dto.UserResponse;
import com.example.sns.entity.User;
import com.example.sns.exception.DuplicateUserException;
import com.example.sns.exception.LoginFailedException;
import com.example.sns.exception.UserNotAuthenticatedException;
import com.example.sns.repository.UserRepository;
import com.example.sns.security.JwtTokenProvider;
import java.util.Optional;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** ユーザー登録・ログイン・本人の情報（F01）。 */
@Service
public class AuthService {

	/** users の UNIQUE の名前（V1__create_users.sql）。 */
	private static final String USERNAME_KEY = "users_username_key";
	private static final String EMAIL_KEY = "users_email_key";

	private final UserRepository userRepository;
	private final PasswordEncoder passwordEncoder;
	private final JwtTokenProvider jwtTokenProvider;
	/** メールアドレスが未登録のときに、照合の相手にする値。 */
	private final String dummyHash;

	public AuthService(UserRepository userRepository, PasswordEncoder passwordEncoder, JwtTokenProvider jwtTokenProvider) {
		this.userRepository = userRepository;
		this.passwordEncoder = passwordEncoder;
		this.jwtTokenProvider = jwtTokenProvider;
		this.dummyHash = passwordEncoder.encode("dummy-password");
	}

	/** 登録して、続けてログインする（UC-01）。 */
	@Transactional
	public AuthResponse signup(SignupRequest request) {
		boolean usernameTaken = userRepository.existsByUsername(request.username());
		boolean emailTaken = userRepository.existsByEmail(request.email());
		if (usernameTaken || emailTaken) {
			throw new DuplicateUserException(usernameTaken, emailTaken);
		}

		User user = new User(request.username(), request.displayName(), request.email(),
				passwordEncoder.encode(request.password()));
		try {
			userRepository.insert(user);
		} catch (DuplicateKeyException ex) {
			// 上の確認のあとに、ほかの人が同じ値で先に登録した
			String message = String.valueOf(ex.getMessage());
			throw new DuplicateUserException(message.contains(USERNAME_KEY), message.contains(EMAIL_KEY));
		}
		return authenticated(user);
	}

	/** メールアドレスとパスワードを照合して、JWT を発行する（UC-02）。 */
	public AuthResponse login(LoginRequest request) {
		Optional<User> user = userRepository.findByEmail(request.email());
		// 未登録でも照合の計算をする。返事の速さのちがいで、登録の有無が分からないようにするため
		boolean matches = passwordEncoder.matches(request.password(), user.map(User::getPasswordHash).orElse(dummyHash));
		if (user.isEmpty() || !matches) {
			throw new LoginFailedException();
		}
		return authenticated(user.get());
	}

	/** ログインしている本人の情報。 */
	public UserResponse findMe(long userId) {
		return userRepository.findById(userId).map(UserResponse::from).orElseThrow(UserNotAuthenticatedException::new);
	}

	private AuthResponse authenticated(User user) {
		return new AuthResponse(jwtTokenProvider.createToken(user.getId()), UserResponse.from(user));
	}
}
