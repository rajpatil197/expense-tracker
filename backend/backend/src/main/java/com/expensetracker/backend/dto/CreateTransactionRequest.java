package com.expensetracker.backend.dto;

import com.expensetracker.backend.entity.TransactionType;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.LocalDate;

public record CreateTransactionRequest(
        @NotNull(message = "Transaction type is required")
        TransactionType type,

        @NotNull(message = "Amount is required")
        @DecimalMin(value = "0.01", message = "Amount must be greater than zero")
        @Digits(integer = 13, fraction = 2, message = "Maximum 2 decimal places allowed")
        BigDecimal amount,

        Long categoryId,

        @Size(max = 200, message = "Note must be at most 200 characters")
        String note,

        LocalDate date
) {}