package com.expensetracker.backend.controller;

import com.expensetracker.backend.dto.BudgetRequest;
import com.expensetracker.backend.dto.BudgetResponse;
import com.expensetracker.backend.security.AuthenticatedUser;
import com.expensetracker.backend.service.BudgetService;
import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api")
public class BudgetController {

    private final BudgetService budgetService;

    public BudgetController(BudgetService budgetService) {
        this.budgetService = budgetService;
    }

    @GetMapping("/accounts/{id}/budgets")
    public List<BudgetResponse> listBudgets(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable Long id,
            @RequestParam(required = false) String month) {
        return budgetService.listBudgets(user.getId(), id, month);
    }

    @PutMapping("/accounts/{id}/budgets")
    public BudgetResponse saveBudget(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable Long id,
            @Valid @RequestBody BudgetRequest request) {
        return budgetService.upsertBudget(user.getId(), id, request);
    }

    @DeleteMapping("/budgets/{budgetId}")
    @ResponseStatus(org.springframework.http.HttpStatus.NO_CONTENT)
    public void deleteBudget(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable Long budgetId) {
        budgetService.deleteBudget(user.getId(), budgetId);
    }
}