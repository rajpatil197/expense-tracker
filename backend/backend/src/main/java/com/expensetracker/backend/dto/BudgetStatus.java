
package com.expensetracker.backend.dto;

public enum BudgetStatus {
    ON_TRACK,   // < 80%  (Green)
    WARNING,    // >= 80% and < 100% (Orange)
    EXCEEDED    // >= 100% (Red)
}