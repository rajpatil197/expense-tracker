package com.expensetracker.backend.dto;

import jakarta.validation.constraints.*;
import java.math.BigDecimal;

public record AccountRequest(
        @NotBlank(message = "Account name is required")
        @Size(min = 2, max = 40, message = "Account name must be between 2 and 40 characters")
        String name,

        @DecimalMin(value = "0.00", message = "Opening balance cannot be negative")
        @Digits(integer = 13, fraction = 2, message = "Maximum 2 decimal places allowed")
        BigDecimal openingBalance
) {}