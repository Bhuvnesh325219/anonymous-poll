package com.pollpulse.api.repository;

import com.pollpulse.api.domain.Survey;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface SurveyRepository extends JpaRepository<Survey, Long> {

    Optional<Survey> findByShareSlug(String shareSlug);

    boolean existsByShareSlug(String shareSlug);

    List<Survey> findByOwnerIdOrderByCreatedAtDesc(Long ownerId);
}
