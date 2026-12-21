package com.example.sns.entity;

import java.time.OffsetDateTime;

/** ユーザー表（users）の1行。値は MyBatis が入れる。 */
public class User {

	private Long id;
	private String username;
	private String displayName;
	private String email;
	private String passwordHash;
	private String bio;
	private String iconKey;
	private OffsetDateTime createdAt;
	private OffsetDateTime updatedAt;

	/** MyBatis が、DB から読んだ行を入れるときに使う。 */
	protected User() {
	}

	/** 新しく登録するユーザーを作る。id と日時は、DB が決める。 */
	public User(String username, String displayName, String email, String passwordHash) {
		this.username = username;
		this.displayName = displayName;
		this.email = email;
		this.passwordHash = passwordHash;
	}

	public Long getId() { return id; }

	public String getUsername() { return username; }

	public String getDisplayName() { return displayName; }

	public String getEmail() { return email; }

	public String getPasswordHash() { return passwordHash; }

	public String getBio() { return bio; }

	public String getIconKey() { return iconKey; }

	public OffsetDateTime getCreatedAt() { return createdAt; }

	public OffsetDateTime getUpdatedAt() { return updatedAt; }
}
