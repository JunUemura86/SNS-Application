package com.example.sns.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.hamcrest.Matchers.aMapWithSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.options;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.example.sns.entity.User;
import com.example.sns.exception.Messages;
import com.example.sns.repository.UserRepository;
import com.example.sns.security.JwtTokenProvider;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;
import javax.crypto.SecretKey;
import javax.crypto.spec.SecretKeySpec;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.security.oauth2.jwt.NimbusJwtEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.json.JsonMapper;

/**
 * 登録・ログイン・認可を、本物の DB（Docker の PostgreSQL、5433）を使って確かめる。
 * @Transactional を付けているので、書いたデータはテストごとに取り消される。
 */
@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class AuthApiTest {

	private static final String USERNAME = "test_user";
	private static final String EMAIL = "test_user@example.test";
	private static final String PASSWORD = "password1";

	@Autowired
	private MockMvc mockMvc;

	@Autowired
	private JsonMapper jsonMapper;

	@Autowired
	private UserRepository userRepository;

	@Autowired
	private PasswordEncoder passwordEncoder;

	@Autowired
	private JwtTokenProvider jwtTokenProvider;

	@Autowired
	private JwtEncoder jwtEncoder;

	// ---------- 登録 ----------

	@Test
	void 登録するとユーザーが保存されてJWTが返る() throws Exception {
		String body = signup(Map.of())
				.andExpect(status().isCreated())
				.andExpect(jsonPath("$.user.username").value(USERNAME))
				.andExpect(jsonPath("$.user.displayName").value("テスト"))
				.andExpect(jsonPath("$.user", aMapWithSize(3)))
				.andReturn().getResponse().getContentAsString();

		User saved = userRepository.findByEmail(EMAIL).orElseThrow();
		assertThat(saved.getPasswordHash()).hasSize(60).startsWith("$2").isNotEqualTo(PASSWORD);
		assertThat(passwordEncoder.matches(PASSWORD, saved.getPasswordHash())).isTrue();
		assertThat(saved.getBio()).isEmpty();
		assertThat(saved.getCreatedAt()).isNotNull();

		String token = jsonMapper.readTree(body).get("token").asString();
		assertThat(jwtTokenProvider.getUserId(token)).contains(saved.getId());
	}

	@Test
	void 前後の空白を除きメールを小文字にして保存する() throws Exception {
		signup(Map.of("username", " " + USERNAME + " ", "displayName", "　テスト ", "email", " Test_User@Example.TEST "))
				.andExpect(status().isCreated())
				.andExpect(jsonPath("$.user.displayName").value("テスト"));

		assertThat(userRepository.findByEmail(EMAIL)).isPresent();
	}

	@ParameterizedTest
	@CsvSource({
			"username, abc",
			"username, abcdefghij12345",
			"password, abcdefg1",
	})
	void 決まりの境目ちょうどなら登録できる(String field, String value) throws Exception {
		signup(Map.of(field, value)).andExpect(status().isCreated());
	}

	@Test
	void 表示名は絵文字も1文字と数えて30文字まで() throws Exception {
		signup(Map.of("displayName", "😀".repeat(30))).andExpect(status().isCreated());
		expectFieldError(signup(Map.of("displayName", "😀".repeat(31))), "displayName", Messages.M07_DISPLAY_NAME);
	}

	@Test
	void パスワードは72バイトまで() throws Exception {
		signup(Map.of("password", "a1" + "x".repeat(70))).andExpect(status().isCreated());
		expectFieldError(signup(Map.of("password", "a1" + "x".repeat(71))), "password", Messages.M09);
		// 26文字だが、日本語は1文字3バイトなので 74バイトになる
		expectFieldError(signup(Map.of("password", "a1" + "あ".repeat(24))), "password", Messages.M09);
	}

	@ParameterizedTest
	@ValueSource(strings = {"ab", "abcdefghij123456", "Taro", "taro-1", "たろう"})
	void ユーザーIDの形がちがうとM08(String username) throws Exception {
		expectFieldError(signup(Map.of("username", username)), "username", Messages.M08);
	}

	@ParameterizedTest
	@ValueSource(strings = {"abcdef1", "abcdefgh", "12345678"})
	void パスワードの決まりに合わないとM09(String password) throws Exception {
		expectFieldError(signup(Map.of("password", password)), "password", Messages.M09);
	}

	@ParameterizedTest
	@ValueSource(strings = {"taro", "taro@example", "@example.com", "ta ro@example.com", "taro@example."})
	void メールの形がちがうとM22(String email) throws Exception {
		expectFieldError(signup(Map.of("email", email)), "email", Messages.M22);
	}

	@Test
	void メールが255文字を超えると形より先に文字数の文言を返す() throws Exception {
		expectFieldError(signup(Map.of("email", "a".repeat(256))), "email", Messages.M07_EMAIL);
	}

	@Test
	void 何も入力しないと全部の項目にM06を返す() throws Exception {
		postJson("/api/auth/signup", Map.of("username", " ", "displayName", "　", "password", ""))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.code").value("VALIDATION"))
				.andExpect(jsonPath("$.fieldErrors.username").value(Messages.M06_USERNAME))
				.andExpect(jsonPath("$.fieldErrors.displayName").value(Messages.M06_DISPLAY_NAME))
				.andExpect(jsonPath("$.fieldErrors.email").value(Messages.M06_EMAIL))
				.andExpect(jsonPath("$.fieldErrors.password").value(Messages.M06_PASSWORD));
	}

	@Test
	void ユーザーIDだけが重複するとM05だけを返す() throws Exception {
		signup(Map.of()).andExpect(status().isCreated());

		signup(Map.of("email", "other@example.test"))
				.andExpect(status().isConflict())
				.andExpect(jsonPath("$.code").value("CONFLICT"))
				.andExpect(jsonPath("$.fieldErrors", aMapWithSize(1)))
				.andExpect(jsonPath("$.fieldErrors.username").value(Messages.M05));
	}

	@Test
	void メールは大文字がちがっても重複としてM04を返す() throws Exception {
		signup(Map.of()).andExpect(status().isCreated());

		signup(Map.of("username", "other_user", "email", "TEST_USER@example.test"))
				.andExpect(status().isConflict())
				.andExpect(jsonPath("$.fieldErrors", aMapWithSize(1)))
				.andExpect(jsonPath("$.fieldErrors.email").value(Messages.M04));
	}

	@Test
	void 両方が重複すると両方の文言を返す() throws Exception {
		signup(Map.of()).andExpect(status().isCreated());

		signup(Map.of())
				.andExpect(status().isConflict())
				.andExpect(jsonPath("$.fieldErrors.username").value(Messages.M05))
				.andExpect(jsonPath("$.fieldErrors.email").value(Messages.M04));
	}

	/** AuthService は、この名前でどちらの重複かを見分けている。 */
	@Test
	void DBの重複のエラーには制約の名前が入り入力した値は入らない() {
		userRepository.insert(new User(USERNAME, "テスト", EMAIL, "hash"));

		assertThatThrownBy(() -> userRepository.insert(new User("other_user", "テスト", EMAIL, "hash")))
				.isInstanceOf(DuplicateKeyException.class)
				.hasMessageContaining("users_email_key")
				.hasMessageNotContaining(EMAIL);
	}

	@Test
	void JSONの形がおかしいと400を返す() throws Exception {
		mockMvc.perform(post("/api/auth/signup").contentType(MediaType.APPLICATION_JSON).content("{"))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.code").value("BAD_REQUEST"));
	}

	// ---------- ログイン ----------

	@Test
	void 正しいメールとパスワードでログインできる() throws Exception {
		signup(Map.of()).andExpect(status().isCreated());

		login(" TEST_USER@example.test ", PASSWORD)
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.token").isNotEmpty())
				.andExpect(jsonPath("$.user.username").value(USERNAME));
	}

	@Test
	void パスワードちがいと未登録のメールは同じ返事になる() throws Exception {
		signup(Map.of()).andExpect(status().isCreated());

		String wrongPassword = login(EMAIL, "password2")
				.andExpect(status().isUnauthorized())
				.andExpect(jsonPath("$.code").value("M-03"))
				.andReturn().getResponse().getContentAsString();
		String unknownEmail = login("nobody@example.test", PASSWORD)
				.andExpect(status().isUnauthorized())
				.andReturn().getResponse().getContentAsString();

		assertThat(unknownEmail).isEqualTo(wrongPassword);
	}

	@Test
	void 長すぎるパスワードでもサーバーのエラーにならない() throws Exception {
		signup(Map.of()).andExpect(status().isCreated());

		login(EMAIL, "a1".repeat(100)).andExpect(status().isUnauthorized());
	}

	@Test
	void ログインで空の項目はM06を返す() throws Exception {
		login("", "")
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.fieldErrors.email").value(Messages.M06_EMAIL))
				.andExpect(jsonPath("$.fieldErrors.password").value(Messages.M06_PASSWORD));
	}

	@Test
	void 正しくないJWTが付いていてもログインできる() throws Exception {
		signup(Map.of()).andExpect(status().isCreated());

		mockMvc.perform(post("/api/auth/login")
				.header("Authorization", "Bearer broken")
				.contentType(MediaType.APPLICATION_JSON)
				.content(jsonMapper.writeValueAsString(Map.of("email", EMAIL, "password", PASSWORD))))
				.andExpect(status().isOk());
	}

	// ---------- 認可 ----------

	@Test
	void 正しいJWTなら本人の情報が返る() throws Exception {
		signup(Map.of()).andExpect(status().isCreated());
		long id = userRepository.findByEmail(EMAIL).orElseThrow().getId();

		me(jwtTokenProvider.createToken(id))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.id").value(id))
				.andExpect(jsonPath("$.username").value(USERNAME));
	}

	@Test
	void JWTがないと401を返す() throws Exception {
		expectM02(mockMvc.perform(get("/api/auth/me")));
	}

	@Test
	void まだないURLもJWTがないと401でJWTがあれば404を返す() throws Exception {
		expectM02(mockMvc.perform(get("/api/posts")));

		mockMvc.perform(get("/api/posts").header("Authorization", "Bearer " + jwtTokenProvider.createToken(1)))
				.andExpect(status().isNotFound())
				.andExpect(jsonPath("$.code").value("NOT_FOUND"));
	}

	@Test
	void 期限切れのJWTは401を返す() throws Exception {
		long id = insertUser();
		Instant now = Instant.now();

		// 期限の1分後までは、時計のずれとして許される（Spring Security の決まり）ので、それより前にする
		expectM02(me(token(jwtEncoder, id, now.minusSeconds(90_000), now.minusSeconds(3_600))));
	}

	@Test
	void 別の鍵で署名したJWTは401を返す() throws Exception {
		long id = insertUser();
		SecretKey otherKey = new SecretKeySpec("another-key-another-key-another-key".getBytes(), "HmacSHA256");
		JwtEncoder otherEncoder = NimbusJwtEncoder.withSecretKey(otherKey).algorithm(MacAlgorithm.HS256).build();
		Instant now = Instant.now();

		expectM02(me(token(otherEncoder, id, now, now.plusSeconds(3_600))));
	}

	@Test
	void 署名のないJWTは401を返す() throws Exception {
		insertUser();
		// {"alg":"none"} . {"sub":"1"} . 署名なし
		expectM02(me("eyJhbGciOiJub25lIn0.eyJzdWIiOiIxIn0."));
	}

	@Test
	void ユーザーがもういないJWTは401を返す() throws Exception {
		expectM02(me(jwtTokenProvider.createToken(Long.MAX_VALUE)));
	}

	// ---------- CORS（ほかのサイトからの呼び出し） ----------

	@ParameterizedTest
	@ValueSource(strings = {"http://localhost:5174", "http://127.0.0.1:5174"})
	void 画面の5174からはJWTを付けて呼び出せる(String origin) throws Exception {
		preflight(origin)
				.andExpect(status().isOk())
				.andExpect(header().string("Access-Control-Allow-Origin", origin));
	}

	@ParameterizedTest
	@ValueSource(strings = {"http://localhost:5173", "https://example.com"})
	void ほかの場所からは呼び出せない(String origin) throws Exception {
		preflight(origin)
				.andExpect(status().isForbidden())
				.andExpect(header().doesNotExist("Access-Control-Allow-Origin"));
	}

	// ---------- 手伝いのメソッド ----------

	/** 正しい入力の一部だけを、changes で差し替えて登録する。 */
	private ResultActions signup(Map<String, String> changes) throws Exception {
		Map<String, String> body = new LinkedHashMap<>(Map.of(
				"username", USERNAME, "displayName", "テスト", "email", EMAIL, "password", PASSWORD));
		body.putAll(changes);
		return postJson("/api/auth/signup", body);
	}

	private ResultActions login(String email, String password) throws Exception {
		return postJson("/api/auth/login", Map.of("email", email, "password", password));
	}

	private ResultActions postJson(String path, Map<String, String> body) throws Exception {
		return mockMvc.perform(post(path)
				.contentType(MediaType.APPLICATION_JSON)
				.content(jsonMapper.writeValueAsString(body)));
	}

	private ResultActions me(String token) throws Exception {
		return mockMvc.perform(get("/api/auth/me").header("Authorization", "Bearer " + token));
	}

	private ResultActions preflight(String origin) throws Exception {
		return mockMvc.perform(options("/api/auth/me")
				.header("Origin", origin)
				.header("Access-Control-Request-Method", "GET")
				.header("Access-Control-Request-Headers", "Authorization"));
	}

	private long insertUser() {
		User user = new User(USERNAME, "テスト", EMAIL, "hash");
		userRepository.insert(user);
		return user.getId();
	}

	private static String token(JwtEncoder encoder, long userId, Instant issuedAt, Instant expiresAt) {
		JwtClaimsSet claims = JwtClaimsSet.builder()
				.subject(String.valueOf(userId)).issuedAt(issuedAt).expiresAt(expiresAt).build();
		return encoder.encode(JwtEncoderParameters.from(JwsHeader.with(MacAlgorithm.HS256).build(), claims)).getTokenValue();
	}

	private static void expectFieldError(ResultActions result, String field, String message) throws Exception {
		result.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.code").value("VALIDATION"))
				.andExpect(jsonPath("$.fieldErrors", aMapWithSize(1)))
				.andExpect(jsonPath("$.fieldErrors." + field).value(message));
	}

	private static void expectM02(ResultActions result) throws Exception {
		result.andExpect(status().isUnauthorized())
				.andExpect(jsonPath("$.code").value("M-02"))
				.andExpect(jsonPath("$.message").value(Messages.M02));
	}
}
