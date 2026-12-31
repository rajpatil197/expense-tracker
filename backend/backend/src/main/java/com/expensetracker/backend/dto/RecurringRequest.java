
package com.expensetracker.backend.dto;

import com.expensetracker.backend.entity.RecurrenceFrequency;
import com.expensetracker.backend.entity.TransactionType;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.LocalDate;

public record RecurringRequest(
        @NotNull(message = "Account is required") Long accountId,
        @NotNull(message = "Type is required") TransactionType type,
        @NotNull @DecimalMin("0.01") @Digits(integer = 13, fraction = 2) BigDecimal amount,
        Long categoryId,
        @Size(max = 200) String note,
        @NotNull(message = "Frequency is required") RecurrenceFrequency frequency,
        @NotNull(message = "Start / next run date is required") LocalDate nextRunDate,
        LocalDate endDate
) {}