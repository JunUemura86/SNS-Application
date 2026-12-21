package com.example.sns.repository;

import com.example.sns.entity.User;
import java.util.Optional;
import org.apache.ibatis.annotations.Mapper;

/** ユーザー表（users）の読み書き。SQL は resources/mapper/UserRepository.xml に書く。 */
@Mapper
public interface UserRepository {

	Optional<User> findById(long id);

	/** メールアドレスは小文字にそろえてから渡す。 */
	Optional<User> findByEmail(String email);

	boolean existsByUsername(String username);

	boolean existsByEmail(String email);

	/** 1行追加する。採番された id は、渡した user に入る。 */
	void insert(User user);
}
