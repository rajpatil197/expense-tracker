package com.expensetracker.backend.service;

import com.expensetracker.backend.dto.*;
import com.expensetracker.backend.entity.*;
import com.expensetracker.backend.exception.BadRequestException;
import com.expensetracker.backend.exception.ResourceNotFoundException;
import com.expensetracker.backend.repository.CategoryRepository;
import com.expensetracker.backend.repository.TransactionRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.util.*;

@Service
public class TransactionService {

    private static final DateTimeFormatter LABEL_FMT = DateTimeFormatter.ofPattern("MMM yyyy", Locale.ENGLISH);

    private final TransactionRepository transactionRepository;
    private final CategoryRepository categoryRepository;
    private final AccountService accountService;

    public TransactionService(
            TransactionRepository transactionRepository,
            CategoryRepository categoryRepository,
            AccountService accountService) {
        this.transactionRepository = transactionRepository;
        this.categoryRepository = categoryRepository;
        this.accountService = accountService;
    }

    @Transactional
    public TransactionResponse createTransaction(Long userId, Long accountId, CreateTransactionRequest req) {
        BankAccount account = accountService.getOwnedAccount(userId, accountId);

        LocalDate txnDate = req.date() != null ? req.date() : LocalDate.now();
        validateDateNotTooFarInFuture(txnDate);

        Category category = resolveCategory(req.type(), req.categoryId());

        Transaction txn = new Transaction();
        txn.setAccount(account);
        txn.setType(req.type());
        txn.setAmount(req.amount());
        txn.setCategory(category);
        txn.setNote(cleanNote(req.note()));
        txn.setTxnDate(txnDate);

        return toResponse(transactionRepository.save(txn));
    }

    @Transactional
    public TransactionResponse updateTransaction(Long userId, Long transactionId, UpdateTransactionRequest req) {
        Transaction txn = transactionRepository.findByIdAndAccountUserId(transactionId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Transaction not found"));

        validateDateNotTooFarInFuture(req.date());
        Category category = resolveCategory(txn.getType(), req.categoryId());

        txn.setAmount(req.amount());
        txn.setCategory(category);
        txn.setNote(cleanNote(req.note()));
        txn.setTxnDate(req.date());

        return toResponse(transactionRepository.save(txn));
    }

    @Transactional
    public void deleteTransaction(Long userId, Long transactionId) {
        Transaction txn = transactionRepository.findByIdAndAccountUserId(transactionId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Transaction not found"));
        transactionRepository.delete(txn);
    }

    @Transactional(readOnly = true)
    public PagedResponse<TransactionResponse> listTransactions(
            Long userId, Long accountId, String monthParam, TransactionFilterType filterType, int page, int size) {
        accountService.getOwnedAccount(userId, accountId);

        int safePage = Math.max(0, page);
        int safeSize = Math.min(Math.max(1, size), 100);
        Pageable pageable = PageRequest.of(safePage, safeSize);

        YearMonth ym = parseOptionalMonth(monthParam);
        Page<Transaction> result;

        if (ym == null) {
            result = switch (filterType) {
                case ALL -> transactionRepository.findByAccountIdOrderByTxnDateDescIdDesc(accountId, pageable);
                case CREDIT -> transactionRepository.findByAccountIdAndTypeOrderByTxnDateDescIdDesc(
                        accountId, TransactionType.CREDIT, pageable);
                case DEBIT -> transactionRepository.findByAccountIdAndTypeOrderByTxnDateDescIdDesc(
                        accountId, TransactionType.DEBIT, pageable);
            };
        } else {
            LocalDate start = ym.atDay(1);
            LocalDate end = ym.atEndOfMonth();
            result = switch (filterType) {
                case ALL -> transactionRepository.findByAccountIdAndTxnDateBetweenOrderByTxnDateDescIdDesc(
                        accountId, start, end, pageable);
                case CREDIT -> transactionRepository.findByAccountIdAndTypeAndTxnDateBetweenOrderByTxnDateDescIdDesc(
                        accountId, TransactionType.CREDIT, start, end, pageable);
                case DEBIT -> transactionRepository.findByAccountIdAndTypeAndTxnDateBetweenOrderByTxnDateDescIdDesc(
                        accountId, TransactionType.DEBIT, start, end, pageable);
            };
        }

        List<TransactionResponse> items = result.getContent().stream().map(this::toResponse).toList();
        return new PagedResponse<>(
                items,
                result.getNumber(),
                result.getSize(),
                result.getTotalElements(),
                result.getTotalPages(),
                result.isFirst(),
                result.isLast()
        );
    }

    @Transactional(readOnly = true)
    public TotalsResponse getTotals(Long userId, Long accountId, String monthParam, TransactionFilterType filterType) {
        accountService.getOwnedAccount(userId, accountId);

        YearMonth ym = parseOptionalMonth(monthParam);
        Object[] row = (ym == null
                ? transactionRepository.aggregateAllMonths(accountId)
                : transactionRepository.aggregateByDateRange(accountId, ym.atDay(1), ym.atEndOfMonth())
        ).get(0);

        BigDecimal credited = toBigDecimal(row[0]);
        BigDecimal debited = toBigDecimal(row[1]);
        long creditCount = ((Number) row[2]).longValue();
        long debitCount = ((Number) row[3]).longValue();

        if (filterType == TransactionFilterType.CREDIT) {
            debited = BigDecimal.ZERO;
            debitCount = 0;
        } else if (filterType == TransactionFilterType.DEBIT) {
            credited = BigDecimal.ZERO;
            creditCount = 0;
        }

        return new TotalsResponse(
                credited,
                debited,
                credited.subtract(debited),
                creditCount,
                debitCount,
                creditCount + debitCount
        );
    }

    @Transactional(readOnly = true)
    public AccountSummaryResponse getSummary(Long userId, Long accountId, String monthParam) {
        BankAccount account = accountService.getOwnedAccount(userId, accountId);
        YearMonth ym = parseMonthOrCurrent(monthParam);

        BigDecimal balance = transactionRepository.calculateBalance(accountId);
        Object[] monthRow = transactionRepository
                .aggregateByDateRange(accountId, ym.atDay(1), ym.atEndOfMonth())
                .get(0);

        return new AccountSummaryResponse(
                account.getId(),
                account.getName(),
                ym.toString(),
                balance,
                toBigDecimal(monthRow[0]),
                toBigDecimal(monthRow[1])
        );
    }

    @Transactional(readOnly = true)
    public List<MonthlyChartPoint> getChart(Long userId, Long accountId, String monthParam, int months) {
        accountService.getOwnedAccount(userId, accountId);
        int safeMonths = Math.min(Math.max(1, months), 24);

        YearMonth endMonth = parseMonthOrCurrent(monthParam);
        YearMonth startMonth = endMonth.minusMonths(safeMonths - 1L);

        List<Object[]> rows = transactionRepository.aggregateMonthlyChart(
                accountId, startMonth.atDay(1), endMonth.atEndOfMonth());

        Map<String, Object[]> byMonth = new HashMap<>();
        for (Object[] row : rows) {
            byMonth.put((String) row[0], row);
        }

        List<MonthlyChartPoint> points = new ArrayList<>(safeMonths);
        for (int i = 0; i < safeMonths; i++) {
            YearMonth current = startMonth.plusMonths(i);
            String key = current.toString();
            Object[] row = byMonth.get(key);

            BigDecimal credited = row != null ? toBigDecimal(row[1]) : BigDecimal.ZERO;
            BigDecimal debited = row != null ? toBigDecimal(row[2]) : BigDecimal.ZERO;

            points.add(new MonthlyChartPoint(key, current.format(LABEL_FMT), credited, debited));
        }
        return points;
    }

    // --- Helpers ---

    private Category resolveCategory(TransactionType type, Long categoryId) {
        if (type == TransactionType.CREDIT) {
            return null; // §8: Category is ignored for a credit
        }
        if (categoryId == null) {
            throw new BadRequestException("Category is required for an expense");
        }
        return categoryRepository.findById(categoryId)
                .orElseThrow(() -> new BadRequestException("Invalid category"));
    }

    private void validateDateNotTooFarInFuture(LocalDate date) {
        if (date.isAfter(LocalDate.now().plusYears(1))) {
            throw new BadRequestException("Transaction date cannot be more than one year in the future");
        }
    }

    private String cleanNote(String note) {
        if (note == null) return null;
        String trimmed = note.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    private YearMonth parseOptionalMonth(String monthParam) {
        if (monthParam == null || monthParam.isBlank()) return null;
        try {
            return YearMonth.parse(monthParam.trim());
        } catch (DateTimeParseException ex) {
            throw new BadRequestException("Invalid month format. Expected YYYY-MM (e.g. 2026-12)");
        }
    }

    private YearMonth parseMonthOrCurrent(String monthParam) {
        YearMonth ym = parseOptionalMonth(monthParam);
        return ym != null ? ym : YearMonth.now();
    }

    private BigDecimal toBigDecimal(Object value) {
        if (value == null) return BigDecimal.ZERO;
        return value instanceof BigDecimal bd ? bd : new BigDecimal(value.toString());
    }

    private TransactionResponse toResponse(Transaction t) {
        return new TransactionResponse(
                t.getId(),
                t.getAccount().getId(),
                t.getType(),
                t.getAmount(),
                t.getCategory() != null ? t.getCategory().getId() : null,
                t.getCategory() != null ? t.getCategory().getCategoryname() : null,
                t.getNote(),
                t.getTxnDate(),
                t.getCreatedAt()
        );
    }
}