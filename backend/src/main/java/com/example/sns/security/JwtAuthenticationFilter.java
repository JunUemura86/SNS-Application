package com.example.sns.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.List;
import org.springframework.http.HttpHeaders;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.filter.OncePerRequestFilter;

/**
 * リクエストに付いている JWT を確かめて、「誰の操作か」を記録する。
 *
 * JWT がない・正しくないときも、ここでは断らずに次へ進む（断るかどうかは SecurityConfig が決める）。
 * そのため、古い JWT が付いたままでも、登録とログインはできる。
 *
 * @Component は付けない。付けると、Spring Boot が Spring Security の外側にも登録してしまうため。
 */
public class JwtAuthenticationFilter extends OncePerRequestFilter {

	private static final String BEARER_PREFIX = "Bearer ";

	private final JwtTokenProvider jwtTokenProvider;

	public JwtAuthenticationFilter(JwtTokenProvider jwtTokenProvider) {
		this.jwtTokenProvider = jwtTokenProvider;
	}

	@Override
	protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
			throws ServletException, IOException {
		String header = request.getHeader(HttpHeaders.AUTHORIZATION);
		// 「Bearer」の大文字・小文字は区別しない（HTTP の決まり）
		if (header != null && header.regionMatches(true, 0, BEARER_PREFIX, 0, BEARER_PREFIX.length())) {
			jwtTokenProvider.getUserId(header.substring(BEARER_PREFIX.length()).strip())
					.ifPresent(JwtAuthenticationFilter::setCurrentUser);
		}
		chain.doFilter(request, response);
	}

	/** Controller の @AuthenticationPrincipal で受け取れるように、ユーザーの番号を入れる。 */
	private static void setCurrentUser(Long userId) {
		SecurityContext context = SecurityContextHolder.createEmptyContext();
		context.setAuthentication(UsernamePasswordAuthenticationToken.authenticated(userId, null, List.of()));
		SecurityContextHolder.setContext(context);
	}
}
