package com.expensetracker.backend.service;

import com.expensetracker.backend.dto.CreateTransactionRequest;
import com.expensetracker.backend.dto.MonthlyChartPoint;
import com.expensetracker.backend.entity.*;
import com.expensetracker.backend.exception.BadRequestException;
import com.expensetracker.backend.repository.CategoryRepository;
import com.expensetracker.backend.repository.TransactionRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class TransactionServiceTest {

    @Mock private TransactionRepository transactionRepository;
    @Mock private CategoryRepository categoryRepository;
    @Mock private AccountService accountService;

    @InjectMocks private TransactionService transactionService;

    @Test
    void createDebitWithoutCategoryThrowsBadRequest() {
        when(accountService.getOwnedAccount(1L, 10L)).thenReturn(new BankAccount());

        CreateTransactionRequest req = new CreateTransactionRequest(
                TransactionType.DEBIT, new BigDecimal("250.00"), null, "Lunch", LocalDate.now());

        assertThrows(BadRequestException.class,
                () -> transactionService.createTransaction(1L, 10L, req));
    }

    @Test
    void createTransactionMoreThanOneYearInFutureThrowsBadRequest() {
        when(accountService.getOwnedAccount(1L, 10L)).thenReturn(new BankAccount());

        CreateTransactionRequest req = new CreateTransactionRequest(
                TransactionType.CREDIT, new BigDecimal("100.00"), 1L, "Future", LocalDate.now().plusYears(1).plusDays(1));

        assertThrows(BadRequestException.class,
                () -> transactionService.createTransaction(1L, 10L, req));
    }

    @Test
    void createCreditIgnoresCategoryId() {
        BankAccount account = new BankAccount();
        account.setId(10L);
        when(accountService.getOwnedAccount(1L, 10L)).thenReturn(account);
        when(transactionRepository.save(any(Transaction.class))).thenAnswer(inv -> {
            Transaction t = inv.getArgument(0);
            t.setId(99L);
            return t;
        });

        CreateTransactionRequest req = new CreateTransactionRequest(
                TransactionType.CREDIT, new BigDecimal("5000.00"), 1L, "Salary", LocalDate.now());

        var res = transactionService.createTransaction(1L, 10L, req);

        assertNull(res.categoryId());
        verifyNoInteractions(categoryRepository);
    }

    @Test
    void getChartZeroFillsMissingMonthsInOrder() {
        when(accountService.getOwnedAccount(1L, 10L)).thenReturn(new BankAccount());
        when(transactionRepository.aggregateMonthlyChart(eq(10L), any(), any()))
                .thenReturn(List.<Object[]>of(
                        new Object[]{"2026-12", new BigDecimal("1000.00"), new BigDecimal("400.00")}
                ));

        List<MonthlyChartPoint> points = transactionService.getChart(1L, 10L, "2026-12", 6);

        assertEquals(6, points.size());
        assertEquals("2026-07", points.get(0).month());
        assertEquals(BigDecimal.ZERO, points.get(0).credited());
        assertEquals("2026-12", points.get(5).month());
        assertEquals(new BigDecimal("1000.00"), points.get(5).credited());
    }
}