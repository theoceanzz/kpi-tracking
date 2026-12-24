-- Mỗi (người, trình duyệt) đúng MỘT dòng refresh token.
--
-- Trước đây mã tra rồi mới chèn, không có ràng buộc: hai lần đăng nhập ĐẦU TIÊN cùng lúc từ một trình
-- duyệt tạo hai dòng, sau đó mọi lần đăng nhập / làm mới phiên từ trình duyệt đó trả 500
-- (NonUniqueResultException). Mã mới dùng INSERT ... ON CONFLICT nên BẮT BUỘC có index unique này.
--
-- refresh_tokens là bảng lớn: index tạo CONCURRENTLY (file .conf bên cạnh tắt transaction).
-- DROP trước: lần chạy trước hỏng giữa chừng để lại index INVALID, IF NOT EXISTS sẽ bỏ qua nó.
DROP INDEX CONCURRENTLY IF EXISTS uq_refresh_tokens_user_device;

-- Giữ dòng còn hiệu lực, mới phát nhất. device_info NULL không tính là trùng (unique index cũng vậy).
DELETE FROM refresh_tokens
WHERE id IN (
    SELECT id FROM (
        SELECT id, row_number() OVER (PARTITION BY user_id, device_info
                                      ORDER BY revoked, expires_at DESC, created_at DESC NULLS LAST, id) AS rn
        FROM refresh_tokens
        WHERE device_info IS NOT NULL
    ) d
    WHERE d.rn > 1
);

CREATE UNIQUE INDEX CONCURRENTLY uq_refresh_tokens_user_device ON refresh_tokens (user_id, device_info);
