package com.expensetracker.backend.controller;

import com.expensetracker.backend.dto.*;
import com.expensetracker.backend.security.AuthenticatedUser;
import com.expensetracker.backend.service.TransactionService;
import jakarta.validation.Valid;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.nio.charset.StandardCharsets;
import java.util.List;

@RestController
@RequestMapping("/api")
public class TransactionController {

    private final TransactionService transactionService;

    public TransactionController(TransactionService transactionService) {
        this.transactionService = transactionService;
    }

    @GetMapping("/accounts/{id}/summary")
    public AccountSummaryResponse getSummary(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable Long id,
            @RequestParam(required = false) String month) {
        return transactionService.getSummary(user.getId(), id, month);
    }

    @GetMapping("/accounts/{id}/transactions")
    public PagedResponse<TransactionResponse> listTransactions(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable Long id,
            @RequestParam(required = false) String month,
            @RequestParam(defaultValue = "ALL") TransactionFilterType type,
            @RequestParam(required = false) Long categoryId,
            @RequestParam(required = false) String q,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return transactionService.listTransactions(user.getId(), id, month, type, categoryId, q, page, size);
    }

    @GetMapping("/accounts/{id}/transactions/totals")
    public TotalsResponse getTotals(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable Long id,
            @RequestParam(required = false) String month,
            @RequestParam(defaultValue = "ALL") TransactionFilterType type,
            @RequestParam(required = false) Long categoryId,
            @RequestParam(required = false) String q) {
        return transactionService.getTotals(user.getId(), id, month, type, categoryId, q);
    }

    @GetMapping(value = "/accounts/{id}/transactions/export", produces = "text/csv; charset=UTF-8")
    public ResponseEntity<byte[]> exportCsv(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable Long id,
            @RequestParam(required = false) String month,
            @RequestParam(defaultValue = "ALL") TransactionFilterType type,
            @RequestParam(required = false) Long categoryId,
            @RequestParam(required = false) String q) {
        String csv = transactionService.exportCsv(user.getId(), id, month, type, categoryId, q);
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"transactions.csv\"")
                .contentType(MediaType.parseMediaType("text/csv; charset=UTF-8"))
                .body(csv.getBytes(StandardCharsets.UTF_8));
    }

    @PostMapping("/accounts/{id}/transactions")
    public ResponseEntity<TransactionResponse> createTransaction(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable Long id,
            @Valid @RequestBody CreateTransactionRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(transactionService.createTransaction(user.getId(), id, request));
    }

    @PutMapping("/transactions/{id}")
    public TransactionResponse updateTransaction(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable Long id,
            @Valid @RequestBody UpdateTransactionRequest request) {
        return transactionService.updateTransaction(user.getId(), id, request);
    }

    @DeleteMapping("/transactions/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteTransaction(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable Long id) {
        transactionService.deleteTransaction(user.getId(), id);
    }

    @PostMapping("/transactions/{id}/restore")
    public TransactionResponse restoreTransaction(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable Long id) {
        return transactionService.restoreTransaction(user.getId(), id);
    }

    @GetMapping("/accounts/{id}/chart")
    public List<MonthlyChartPoint> getChart(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable Long id,
            @RequestParam(required = false) String month,
            @RequestParam(defaultValue = "6") int months) {
        return transactionService.getChart(user.getId(), id, month, months);
    }

    @GetMapping("/accounts/{id}/chart/categories")
    public CategoryChartResponse getCategoryChart(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable Long id,
            @RequestParam(required = false) String month) {
        return transactionService.getCategoryChart(user.getId(), id, month);
    }
}