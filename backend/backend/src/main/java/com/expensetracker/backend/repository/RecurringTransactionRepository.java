package com.expensetracker.backend.repository;

import com.expensetracker.backend.entity.RecurringTransaction;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface RecurringTransactionRepository extends JpaRepository<RecurringTransaction, Long> {

    @EntityGraph(attributePaths = {"account", "category"})
    List<RecurringTransaction> findByUserIdOrderByNextRunDateAscIdDesc(Long userId);

    Optional<RecurringTransaction> findByIdAndUserId(Long id, Long userId);

    @EntityGraph(attributePaths = {"account", "category"})
    List<RecurringTransaction> findByUserIdAndActiveTrueAndNextRunDateLessThanEqual(Long userId, LocalDate date);

    @EntityGraph(attributePaths = {"account", "category"})
    List<RecurringTransaction> findByActiveTrueAndNextRunDateLessThanEqual(LocalDate date);
}