package com.expensetracker.backend.repository;

import com.expensetracker.backend.entity.Budget;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface BudgetRepository extends JpaRepository<Budget, Long> {

    @EntityGraph(attributePaths = {"category"})
    List<Budget> findByAccountIdAndBudgetMonthOrderByCategoryIdAsc(Long accountId, String budgetMonth);

    Optional<Budget> findByAccountIdAndCategoryIdAndBudgetMonth(Long accountId, Long categoryId, String budgetMonth);

    Optional<Budget> findByIdAndUserId(Long id, Long userId);
}