
package com.expensetracker.backend.dto;

import com.expensetracker.backend.entity.RecurrenceFrequency;
import com.expensetracker.backend.entity.TransactionType;
import java.math.BigDecimal;
import java.time.LocalDate;

public record RecurringResponse(
        Long id,
        Long accountId,
        String accountName,
        TransactionType type,
        BigDecimal amount,
        Long categoryId,
        String categoryName,
        String note,
        RecurrenceFrequency frequency,
        LocalDate nextRunDate,
        LocalDate endDate,
        boolean active
) {}