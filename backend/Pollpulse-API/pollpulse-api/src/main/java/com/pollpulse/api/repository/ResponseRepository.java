package com.pollpulse.api.repository;

import com.pollpulse.api.domain.Response;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface ResponseRepository extends JpaRepository<Response, Long> {

    List<Response> findByQuestionId(Long questionId);

    boolean existsByQuestionIdAndParticipantToken(Long questionId, String participantToken);

    // ---- durable (Postgres) aggregation for owner results, source of truth ----

    @Query("select count(distinct r.participantToken) from Response r where r.question.id = ?1")
    long countResponders(Long questionId);

    /** Rows of [optionId, count] for SINGLE/MULTI questions. */
    @Query(
            "select r.option.id, count(r) from Response r "
                    + "where r.question.id = ?1 and r.option.id is not null group by r.option.id")
    List<Object[]> countByOption(Long questionId);

    /** Single row [avg, count] for RATING questions. */
    @Query(
            "select coalesce(avg(r.rating), 0), count(r.rating) from Response r "
                    + "where r.question.id = ?1 and r.rating is not null")
    List<Object[]> ratingStats(Long questionId);

    @Query("select r.textAnswer from Response r where r.question.id = ?1 and r.textAnswer is not null")
    List<String> textAnswers(Long questionId);
}
