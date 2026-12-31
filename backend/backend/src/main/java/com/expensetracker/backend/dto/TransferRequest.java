package com.expensetracker.backend.dto;

import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.LocalDate;

public record TransferRequest(
        @NotNull(message = "Source account is required")
        Long fromAccountId,

        @NotNull(message = "Destination account is required")
        Long toAccountId,

        @NotNull(message = "Amount is required")
        @DecimalMin(value = "0.01", message = "Amount must be greater than zero")
        @Digits(integer = 13, fraction = 2, message = "Maximum 2 decimal places allowed")
        BigDecimal amount,

        @Size(max = 200, message = "Note must be at most 200 characters")
        String note,

        LocalDate date
) {}