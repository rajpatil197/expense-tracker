package com.expensetracker.backend.dto;
import java.math.BigDecimal;
import java.util.List;
public record CategoryChartResponse(
        Long accountId,
        String month,
        BigDecimal totalSpent,
        List<CategorySliceResponse> categories
) {}