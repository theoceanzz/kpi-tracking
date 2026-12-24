package com.kpitracking.repository.auth;

import com.kpitracking.entity.auth.RefreshToken;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.Instant;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface RefreshTokenRepository extends JpaRepository<RefreshToken, UUID> {

    Optional<RefreshToken> findByTokenAndRevokedFalse(String token);

    /** Dòng vừa xoay mà token cũ còn trong ân hạn. */
    Optional<RefreshToken> findByPreviousTokenAndPreviousValidUntilAfterAndRevokedFalse(String previousToken, Instant now);

    Optional<RefreshToken> findByUserIdAndDeviceInfo(UUID userId, String deviceInfo);

    /**
     * Phát token cho (người, trình duyệt) trong MỘT câu lệnh: chưa có dòng thì chèn, có rồi thì xoay. Đừng tách thành
     * tra rồi ghi — hai lần đăng nhập cùng lúc sẽ tạo hai dòng hoặc ghi đè mất token của nhau (V63).
     * Token cũ được giữ tới {@code graceUntil} chỉ khi nó còn hiệu lực, không "hồi sinh" token đã thu hồi.
     */
    @Modifying(flushAutomatically = true)
    @Query(nativeQuery = true, value = """
            INSERT INTO refresh_tokens AS rt (user_id, device_info, token, expires_at, revoked, created_at)
            VALUES (:userId, :device, :token, :expiresAt, false, :now)
            ON CONFLICT (user_id, device_info) DO UPDATE SET
                previous_token = CASE WHEN NOT rt.revoked AND rt.expires_at > :now THEN rt.token END,
                previous_valid_until = CASE WHEN NOT rt.revoked AND rt.expires_at > :now
                                            THEN CAST(:graceUntil AS timestamptz) END,
                token = EXCLUDED.token,
                expires_at = EXCLUDED.expires_at,
                revoked = false
            """)
    void issue(@Param("userId") UUID userId, @Param("device") String device, @Param("token") String token,
               @Param("expiresAt") Instant expiresAt, @Param("now") Instant now, @Param("graceUntil") Instant graceUntil);

    @Modifying
    @Query("UPDATE RefreshToken rt SET rt.revoked = true WHERE rt.user.id = :userId")
    void revokeAllByUserId(@Param("userId") UUID userId);

    @Modifying
    @Query("DELETE FROM RefreshToken rt WHERE rt.expiresAt < :now")
    void deleteExpiredTokens(@Param("now") Instant now);
}
