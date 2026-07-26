package com.pollpulse.api.repository;

import com.pollpulse.api.domain.Question;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface QuestionRepository extends JpaRepository<Question, Long> {

    List<Question> findBySurveyIdOrderByPositionAsc(Long surveyId);

    Optional<Question> findByIdAndSurveyId(Long id, Long surveyId);
}
