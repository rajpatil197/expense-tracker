package com.expensetracker.backend.service;

import com.expensetracker.backend.dto.*;
import com.expensetracker.backend.entity.*;
import com.expensetracker.backend.exception.BadRequestException;
import com.expensetracker.backend.exception.ResourceNotFoundException;
import com.expensetracker.backend.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.YearMonth;
import java.time.format.DateTimeParseException;
import java.util.*;

@Service
public class BudgetService {

    private static final BigDecimal EIGHTY = new BigDecimal("80.0");
    private static final BigDecimal HUNDRED = new BigDecimal("100.0");

    private final BudgetRepository budgetRepository;
    private final CategoryRepository categoryRepository;
    private final TransactionRepository transactionRepository;
    private final AccountService accountService;
    private final UserRepository userRepository;

    public BudgetService(
            BudgetRepository budgetRepository,
            CategoryRepository categoryRepository,
            TransactionRepository transactionRepository,
            AccountService accountService,
            UserRepository userRepository) {
        this.budgetRepository = budgetRepository;
        this.categoryRepository = categoryRepository;
        this.transactionRepository = transactionRepository;
        this.accountService = accountService;
        this.userRepository = userRepository;
    }

    @Transactional(readOnly = true)
    public List<BudgetResponse> listBudgets(Long userId, Long accountId, String monthParam) {
        accountService.getOwnedAccount(userId, accountId);
        YearMonth ym = parseMonth(monthParam);

        List<Budget> budgets = budgetRepository.findByAccountIdAndBudgetMonthOrderByCategoryIdAsc(
                accountId, ym.toString());

        Map<Long, BigDecimal> spentByCategory = new HashMap<>();
        for (Object[] row : transactionRepository.sumDebitsByCategory(accountId, ym.atDay(1), ym.atEndOfMonth())) {
            spentByCategory.put((Long) row[0], (BigDecimal) row[2]);
        }

        return budgets.stream()
                .map(b -> toResponse(b, spentByCategory.getOrDefault(b.getCategory().getId(), BigDecimal.ZERO)))
                .toList();
    }

    @Transactional
    public BudgetResponse upsertBudget(Long userId, Long accountId, BudgetRequest request) {
        BankAccount account = accountService.getOwnedAccount(userId, accountId);
        YearMonth ym = parseMonth(request.month());

        Category category = categoryRepository.findById(request.categoryId())
                .orElseThrow(() -> new BadRequestException("Invalid category"));

        Budget budget = budgetRepository
                .findByAccountIdAndCategoryIdAndBudgetMonth(accountId, category.getId(), ym.toString())
                .orElseGet(() -> {
                    Budget b = new Budget();
                    b.setUser(userRepository.getReferenceById(userId));
                    b.setAccount(account);
                    b.setCategory(category);
                    b.setBudgetMonth(ym.toString());
                    return b;
                });

        budget.setAmount(request.amount());
        Budget saved = budgetRepository.save(budget);

        Map<Long, BigDecimal> spentByCategory = new HashMap<>();
        for (Object[] row : transactionRepository.sumDebitsByCategory(accountId, ym.atDay(1), ym.atEndOfMonth())) {
            spentByCategory.put((Long) row[0], (BigDecimal) row[2]);
        }

        return toResponse(saved, spentByCategory.getOrDefault(category.getId(), BigDecimal.ZERO));
    }

    @Transactional
    public void deleteBudget(Long userId, Long budgetId) {
        Budget budget = budgetRepository.findByIdAndUserId(budgetId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Budget not found"));
        budgetRepository.delete(budget);
    }

    private BudgetResponse toResponse(Budget b, BigDecimal spent) {
        BigDecimal budgetAmt = b.getAmount();
        BigDecimal remaining = budgetAmt.subtract(spent);
        BigDecimal pct = spent.multiply(HUNDRED).divide(budgetAmt, 1, RoundingMode.HALF_UP);

        BudgetStatus status;
        if (pct.compareTo(HUNDRED) >= 0) {
            status = BudgetStatus.EXCEEDED;
        } else if (pct.compareTo(EIGHTY) >= 0) {
            status = BudgetStatus.WARNING;
        } else {
            status = BudgetStatus.ON_TRACK;
        }

        return new BudgetResponse(
                b.getId(),
                b.getAccount().getId(),
                b.getCategory().getId(),
                b.getCategory().getCategoryname(),
                b.getBudgetMonth(),
                budgetAmt,
                spent,
                remaining,
                pct,
                status
        );
    }

    private YearMonth parseMonth(String monthParam) {
        if (monthParam == null || monthParam.isBlank()) return YearMonth.now();
        try {
            return YearMonth.parse(monthParam.trim());
        } catch (DateTimeParseException ex) {
            throw new BadRequestException("Invalid month format. Expected YYYY-MM");
        }
    }
}