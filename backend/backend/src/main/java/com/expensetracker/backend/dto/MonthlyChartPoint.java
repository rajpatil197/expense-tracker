// MonthlyChartPoint.java
package com.expensetracker.backend.dto;
import java.math.BigDecimal;

public record MonthlyChartPoint(
        String month,      // e.g. "2026-12"
        String label,      // e.g. "Dec 2026"
        BigDecimal credited,
        BigDecimal debited
) {}