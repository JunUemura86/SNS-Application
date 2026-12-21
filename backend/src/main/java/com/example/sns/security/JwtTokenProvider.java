package com.example.sns.security;

import java.time.Duration;
import java.time.Instant;
import java.util.Optional;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.security.oauth2.jwt.JwtException;
import org.springframework.stereotype.Component;

/** JWT（ログインの通行証）の発行と確認。 */
@Component
public class JwtTokenProvider {

	/** 有効期限。切れたら、もう一度ログインしてもらう。 */
	private static final Duration EXPIRATION = Duration.ofHours(24);

	private final JwtEncoder jwtEncoder;
	private final JwtDecoder jwtDecoder;

	public JwtTokenProvider(JwtEncoder jwtEncoder, JwtDecoder jwtDecoder) {
		this.jwtEncoder = jwtEncoder;
		this.jwtDecoder = jwtDecoder;
	}

	/** JWT を作る。中身は誰でも読めるので、ユーザーの番号・発行日時・期限だけを入れる。 */
	public String createToken(long userId) {
		Instant now = Instant.now();
		JwtClaimsSet claims = JwtClaimsSet.builder()
				.subject(String.valueOf(userId))
				.issuedAt(now)
				.expiresAt(now.plus(EXPIRATION))
				.build();
		JwsHeader header = JwsHeader.with(MacAlgorithm.HS256).build();
		return jwtEncoder.encode(JwtEncoderParameters.from(header, claims)).getTokenValue();
	}

	/** 署名と期限を確かめて、ユーザーの番号を取り出す。正しくない JWT なら、空を返す。 */
	public Optional<Long> getUserId(String token) {
		try {
			return Optional.of(Long.valueOf(jwtDecoder.decode(token).getSubject()));
		} catch (JwtException | NumberFormatException ex) {
			// 期限切れ・書き換え・形のまちがい。よくあることなので、エラーにはしない
			return Optional.empty();
		}
	}
}
