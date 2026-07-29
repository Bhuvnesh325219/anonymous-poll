package com.pollpulse.api.repository;

import com.pollpulse.api.domain.ChatRoom;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ChatRoomRepository extends JpaRepository<ChatRoom, Long> {

    Optional<ChatRoom> findByShareSlug(String shareSlug);

    boolean existsByShareSlug(String shareSlug);

    List<ChatRoom> findByOwnerIdOrderByCreatedAtDesc(Long ownerId);
}
