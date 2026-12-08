// TotalsResponse.java
package com.expensetracker.backend.dto;
import java.math.BigDecimal;

public record TotalsResponse(
        BigDecimal totalCredited,
        BigDecimal totalDebited,
        BigDecimal difference,
        long creditCount,
        long debitCount,
        long totalCount
) {}