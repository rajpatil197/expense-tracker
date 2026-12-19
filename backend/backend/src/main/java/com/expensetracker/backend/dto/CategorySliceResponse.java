
package com.expensetracker.backend.dto;
import java.math.BigDecimal;

public record CategorySliceResponse(
        Long categoryId,
        String categoryName,
        BigDecimal amount,
        BigDecimal percentage
) {}