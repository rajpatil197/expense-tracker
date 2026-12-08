
package com.expensetracker.backend.dto;
import java.math.BigDecimal;

public record AccountSummaryResponse(
        Long accountId,
        String accountName,
        String month,
        BigDecimal remainingBalance,
        BigDecimal creditedThisMonth,
        BigDecimal debitedThisMonth
) {}