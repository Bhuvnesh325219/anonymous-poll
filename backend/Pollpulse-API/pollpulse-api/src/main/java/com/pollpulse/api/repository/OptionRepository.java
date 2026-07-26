package com.pollpulse.api.repository;

import com.pollpulse.api.domain.Option;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface OptionRepository extends JpaRepository<Option, Long> {

    List<Option> findByQuestionIdOrderByPositionAsc(Long questionId);
}
