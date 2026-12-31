package com.expensetracker.backend.dto;

import com.expensetracker.backend.entity.TransactionType;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

public record TransactionResponse(
        Long id,
        Long accountId,
        TransactionType type,
        BigDecimal amount,
        Long categoryId,
        String categoryName,
        String note,
        LocalDate date,
        Instant createdAt,
        boolean transfer
) {}