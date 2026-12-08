package com.expensetracker.backend.dto;

import java.math.BigDecimal;
import java.time.Instant;

public record AccountResponse(
        Long id,
        String name,
        BigDecimal remainingBalance,
        Instant createdAt
) {}