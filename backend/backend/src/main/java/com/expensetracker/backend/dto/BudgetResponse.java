package com.expensetracker.backend.dto;
import java.math.BigDecimal;
public record BudgetResponse(
        Long id,
        Long accountId,
        Long categoryId,
        String categoryName,
        String month,
        BigDecimal budgetAmount,
        BigDecimal spentAmount,
        BigDecimal remainingAmount,
        BigDecimal percentage,
        BudgetStatus status
) {}