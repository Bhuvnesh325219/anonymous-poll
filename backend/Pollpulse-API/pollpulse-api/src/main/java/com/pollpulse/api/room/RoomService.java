package com.pollpulse.api.room;

import com.pollpulse.api.domain.ChatRoom;
import com.pollpulse.api.domain.RoomStatus;
import com.pollpulse.api.repository.ChatRoomRepository;
import com.pollpulse.api.repository.OwnerRepository;
import com.pollpulse.api.room.dto.CreateRoomRequest;
import com.pollpulse.api.room.dto.RoomPublicView;
import com.pollpulse.api.room.dto.RoomResponse;
import com.pollpulse.api.security.SecurityUtils;
import com.pollpulse.api.survey.SlugGenerator;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

/** Owner-scoped management of standalone chat rooms. */
@Service
public class RoomService {

    private static final int SLUG_LENGTH = 8;
    private static final int SLUG_MAX_ATTEMPTS = 10;

    private final ChatRoomRepository roomRepository;
    private final OwnerRepository ownerRepository;
    private final SlugGenerator slugGenerator;

    public RoomService(
            ChatRoomRepository roomRepository,
            OwnerRepository ownerRepository,
            SlugGenerator slugGenerator) {
        this.roomRepository = roomRepository;
        this.ownerRepository = ownerRepository;
        this.slugGenerator = slugGenerator;
    }

    @Transactional
    public RoomResponse create(Long ownerId, CreateRoomRequest req) {
        ChatRoom room = new ChatRoom();
        room.setOwner(ownerRepository.getReferenceById(ownerId));
        room.setName(req.name().trim());
        room.setStatus(RoomStatus.OPEN);
        room.setShareSlug(generateUniqueSlug());
        return RoomResponse.from(roomRepository.save(room));
    }

    @Transactional(readOnly = true)
    public List<RoomResponse> list() {
        return roomRepository
                .findByOwnerIdOrderByCreatedAtDesc(SecurityUtils.currentOwnerId())
                .stream()
                .map(RoomResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public RoomResponse get(Long id) {
        return RoomResponse.from(getEntity(id));
    }

    @Transactional
    public RoomResponse close(Long id) {
        ChatRoom room = getEntity(id);
        room.setStatus(RoomStatus.CLOSED);
        return RoomResponse.from(room);
    }

    @Transactional
    public void delete(Long id) {
        roomRepository.delete(getEntity(id));
    }

    @Transactional(readOnly = true)
    public RoomPublicView getPublicView(String slug) {
        return RoomPublicView.from(requireRoom(slug));
    }

    private ChatRoom getEntity(Long id) {
        ChatRoom room =
                roomRepository
                        .findById(id)
                        .orElseThrow(
                                () ->
                                        new ResponseStatusException(
                                                HttpStatus.NOT_FOUND, "Room not found"));
        if (!room.getOwner().getId().equals(SecurityUtils.currentOwnerId())) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Room not found");
        }
        return room;
    }

    private ChatRoom requireRoom(String slug) {
        return roomRepository
                .findByShareSlug(slug)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Room not found"));
    }

    private String generateUniqueSlug() {
        for (int attempt = 0; attempt < SLUG_MAX_ATTEMPTS; attempt++) {
            String slug = slugGenerator.generate(SLUG_LENGTH);
            if (!roomRepository.existsByShareSlug(slug)) {
                return slug;
            }
        }
        throw new ResponseStatusException(
                HttpStatus.INTERNAL_SERVER_ERROR, "Could not generate a unique share slug");
    }
}
