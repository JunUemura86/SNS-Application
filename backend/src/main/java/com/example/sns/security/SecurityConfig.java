package com.example.sns.security;

import jakarta.servlet.DispatcherType;
import java.util.Base64;
import java.util.List;
import javax.crypto.SecretKey;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.security.oauth2.jwt.NimbusJwtEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

/** 認証（誰か）と認可（何をしてよいか）の決まり。 */
@Configuration
public class SecurityConfig {

	/** HS256 で使う鍵の、いちばん短い長さ。 */
	private static final int MIN_KEY_BYTES = 32;

	/** API の呼び出しを許可する画面の場所（CLAUDE.md で 5174 に決めている）。 */
	private static final List<String> ALLOWED_ORIGINS = List.of("http://localhost:5174", "http://127.0.0.1:5174");

	@Bean
	SecurityFilterChain securityFilterChain(
			HttpSecurity http, JwtTokenProvider jwtTokenProvider, ApiAuthenticationEntryPoint entryPoint) {
		return http
				.cors(Customizer.withDefaults())
				// Cookie を使わず、JWT をヘッダーで送るので、CSRF 対策はいらない
				.csrf(AbstractHttpConfigurer::disable)
				// Spring Security が用意するログイン画面などは使わない
				.formLogin(AbstractHttpConfigurer::disable)
				.httpBasic(AbstractHttpConfigurer::disable)
				.logout(AbstractHttpConfigurer::disable)
				// サーバーはログイン状態を覚えない（ステートレス）
				.sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
				.authorizeHttpRequests(authorize -> authorize
						// エラーの返事を作るための、サーバーの中での呼び直し
						.dispatcherTypeMatchers(DispatcherType.ERROR).permitAll()
						.requestMatchers(HttpMethod.POST, "/api/auth/signup", "/api/auth/login").permitAll()
						// それ以外は、これから作る API も含めて、すべて JWT が必要
						.anyRequest().authenticated())
				.exceptionHandling(handling -> handling.authenticationEntryPoint(entryPoint))
				.addFilterBefore(new JwtAuthenticationFilter(jwtTokenProvider), UsernamePasswordAuthenticationFilter.class)
				.build();
	}

	@Bean
	CorsConfigurationSource corsConfigurationSource() {
		CorsConfiguration config = new CorsConfiguration();
		config.setAllowedOrigins(ALLOWED_ORIGINS);
		config.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE"));
		config.setAllowedHeaders(List.of(HttpHeaders.AUTHORIZATION, HttpHeaders.CONTENT_TYPE));
		UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
		source.registerCorsConfiguration("/api/**", config);
		return source;
	}

	@Bean
	PasswordEncoder passwordEncoder() {
		return new BCryptPasswordEncoder();
	}

	/** JWT の署名の鍵。ない・短い・Base64 でないときは、サーバーの起動を止める。 */
	@Bean
	SecretKey jwtSecretKey(@Value("${app.jwt.secret}") String secret) {
		byte[] key;
		try {
			key = Base64.getDecoder().decode(secret.strip());
		} catch (IllegalArgumentException ex) {
			// 元のエラーには鍵の一部が出ることがあるので、つなげない
			throw new IllegalStateException("JWT_SECRET が Base64 の形ではありません。backend/.env.example を見て作り直してください。");
		}
		if (key.length < MIN_KEY_BYTES) {
			throw new IllegalStateException("JWT_SECRET がないか、短すぎます。backend/.env.example を見て設定してください。");
		}
		return new SecretKeySpec(key, "HmacSHA256");
	}

	@Bean
	JwtEncoder jwtEncoder(SecretKey jwtSecretKey) {
		return NimbusJwtEncoder.withSecretKey(jwtSecretKey).algorithm(MacAlgorithm.HS256).build();
	}

	@Bean
	JwtDecoder jwtDecoder(SecretKey jwtSecretKey) {
		return NimbusJwtDecoder.withSecretKey(jwtSecretKey).macAlgorithm(MacAlgorithm.HS256).build();
	}
}
