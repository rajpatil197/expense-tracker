package com.expensetracker.backend.service;

import com.expensetracker.backend.dto.*;
import com.expensetracker.backend.entity.*;
import com.expensetracker.backend.exception.BadRequestException;
import com.expensetracker.backend.exception.ResourceNotFoundException;
import com.expensetracker.backend.repository.CategoryRepository;
import com.expensetracker.backend.repository.TransactionRepository;
import com.expensetracker.backend.repository.TransactionSpecs;
import jakarta.persistence.EntityManager;
import jakarta.persistence.criteria.*;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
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
    private final EntityManager entityManager;

    public TransactionService(
            TransactionRepository transactionRepository,
            CategoryRepository categoryRepository,
            AccountService accountService,
            EntityManager entityManager) {
        this.transactionRepository = transactionRepository;
        this.categoryRepository = categoryRepository;
        this.accountService = accountService;
        this.entityManager = entityManager;
    }

    @Transactional
    public TransactionResponse createTransaction(Long userId, Long accountId, CreateTransactionRequest req) {
        BankAccount account = accountService.getOwnedAccount(userId, accountId);

        LocalDate txnDate = req.date() != null ? req.date() : LocalDate.now();
        validateDateNotTooFarInFuture(txnDate);

        Category category = resolveCategory(userId, req.type(), req.categoryId());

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
    public TransferResponse createTransfer(Long userId, TransferRequest req) {
        if (req.fromAccountId().equals(req.toAccountId())) {
            throw new BadRequestException("Source and destination accounts must be different");
        }

        BankAccount from = accountService.getOwnedAccount(userId, req.fromAccountId());
        BankAccount to = accountService.getOwnedAccount(userId, req.toAccountId());

        LocalDate txnDate = req.date() != null ? req.date() : LocalDate.now();
        validateDateNotTooFarInFuture(txnDate);

        UUID groupId = UUID.randomUUID();
        String customNote = cleanNote(req.note());

        Transaction outTxn = new Transaction();
        outTxn.setAccount(from);
        outTxn.setType(TransactionType.DEBIT);
        outTxn.setAmount(req.amount());
        outTxn.setTransfer(true);
        outTxn.setTransferGroupId(groupId);
        outTxn.setTxnDate(txnDate);
        outTxn.setNote(customNote != null ? customNote : "Transfer to " + to.getName());

        Transaction inTxn = new Transaction();
        inTxn.setAccount(to);
        inTxn.setType(TransactionType.CREDIT);
        inTxn.setAmount(req.amount());
        inTxn.setTransfer(true);
        inTxn.setTransferGroupId(groupId);
        inTxn.setTxnDate(txnDate);
        inTxn.setNote(customNote != null ? customNote : "Transfer from " + from.getName());

        transactionRepository.save(outTxn);
        transactionRepository.save(inTxn);

        return new TransferResponse(
                groupId, from.getId(), from.getName(), to.getId(), to.getName(), req.amount(), txnDate, customNote);
    }

    @Transactional
    public TransactionResponse updateTransaction(Long userId, Long transactionId, UpdateTransactionRequest req) {
        Transaction txn = transactionRepository.findByIdAndAccountUserIdAndDeletedAtIsNull(transactionId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Transaction not found"));

        if (txn.isTransfer()) {
            throw new BadRequestException("Transfers cannot be edited directly; delete and recreate the transfer");
        }

        validateDateNotTooFarInFuture(req.date());
        Category category = resolveCategory(userId, txn.getType(), req.categoryId());

        txn.setAmount(req.amount());
        txn.setCategory(category);
        txn.setNote(cleanNote(req.note()));
        txn.setTxnDate(req.date());

        return toResponse(transactionRepository.save(txn));
    }

    @Transactional
    public void deleteTransaction(Long userId, Long transactionId) {
        Transaction txn = transactionRepository.findByIdAndAccountUserIdAndDeletedAtIsNull(transactionId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Transaction not found"));

        Instant now = Instant.now();
        if (txn.getTransferGroupId() != null) {
            List<Transaction> legs = transactionRepository.findByTransferGroupIdAndDeletedAtIsNull(txn.getTransferGroupId());
            legs.forEach(leg -> leg.setDeletedAt(now));
            transactionRepository.saveAll(legs);
        } else {
            txn.setDeletedAt(now);
            transactionRepository.save(txn);
        }
    }

    @Transactional
    public TransactionResponse restoreTransaction(Long userId, Long transactionId) {
        Transaction txn = transactionRepository.findByIdAndAccountUserIdAndDeletedAtIsNotNull(transactionId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Deleted transaction not found"));

        if (txn.getDeletedAt().isBefore(Instant.now().minusSeconds(15))) {
            throw new BadRequestException("Undo window has expired");
        }

        if (txn.getTransferGroupId() != null) {
            List<Transaction> legs = transactionRepository.findByTransferGroupIdAndDeletedAtIsNotNull(txn.getTransferGroupId());
            legs.forEach(leg -> leg.setDeletedAt(null));
            transactionRepository.saveAll(legs);
            return toResponse(txn);
        }

        txn.setDeletedAt(null);
        return toResponse(transactionRepository.save(txn));
    }

    @Transactional(readOnly = true)
    public PagedResponse<TransactionResponse> listTransactions(
            Long userId, Long accountId, String monthParam, TransactionFilterType filterType,
            Long categoryId, String q, int page, int size) {
        accountService.getOwnedAccount(userId, accountId);

        Pageable pageable = PageRequest.of(
                Math.max(0, page),
                Math.min(Math.max(1, size), 100),
                Sort.by(Sort.Order.desc("txnDate"), Sort.Order.desc("id"))
        );

        YearMonth ym = parseOptionalMonth(monthParam);
        Page<Transaction> result = transactionRepository.findAll(
                TransactionSpecs.filter(accountId, ym, filterType, categoryId, q),
                pageable
        );

        return new PagedResponse<>(
                result.getContent().stream().map(this::toResponse).toList(),
                result.getNumber(),
                result.getSize(),
                result.getTotalElements(),
                result.getTotalPages(),
                result.isFirst(),
                result.isLast()
        );
    }

    @Transactional(readOnly = true)
    public TotalsResponse getTotals(
            Long userId, Long accountId, String monthParam, TransactionFilterType filterType,
            Long categoryId, String q) {
        accountService.getOwnedAccount(userId, accountId);
        YearMonth ym = parseOptionalMonth(monthParam);

        CriteriaBuilder cb = entityManager.getCriteriaBuilder();
        CriteriaQuery<Object[]> cq = cb.createQuery(Object[].class);
        Root<Transaction> root = cq.from(Transaction.class);
        Predicate filterPredicate = TransactionSpecs.filter(accountId, ym, filterType, categoryId, q)
                .toPredicate(root, cq, cb);
        Predicate where = cb.and(filterPredicate, cb.isFalse(root.get("transfer")));

        Expression<BigDecimal> creditSum = cb.sum(cb.<BigDecimal>selectCase()
                .when(cb.equal(root.get("type"), TransactionType.CREDIT), root.get("amount"))
                .otherwise(BigDecimal.ZERO));
        Expression<BigDecimal> debitSum = cb.sum(cb.<BigDecimal>selectCase()
                .when(cb.equal(root.get("type"), TransactionType.DEBIT), root.get("amount"))
                .otherwise(BigDecimal.ZERO));
        Expression<Long> creditCount = cb.sum(cb.<Long>selectCase()
                .when(cb.equal(root.get("type"), TransactionType.CREDIT), 1L)
                .otherwise(0L));
        Expression<Long> debitCount = cb.sum(cb.<Long>selectCase()
                .when(cb.equal(root.get("type"), TransactionType.DEBIT), 1L)
                .otherwise(0L));

        cq.multiselect(creditSum, debitSum, creditCount, debitCount).where(where);
        Object[] row = entityManager.createQuery(cq).getSingleResult();

        BigDecimal credited = toBigDecimal(row[0]);
        BigDecimal debited = toBigDecimal(row[1]);
        long cCount = row[2] != null ? ((Number) row[2]).longValue() : 0L;
        long dCount = row[3] != null ? ((Number) row[3]).longValue() : 0L;

        return new TotalsResponse(credited, debited, credited.subtract(debited), cCount, dCount, cCount + dCount);
    }

    @Transactional(readOnly = true)
    public String exportCsv(
            Long userId, Long accountId, String monthParam, TransactionFilterType filterType,
            Long categoryId, String q) {
        accountService.getOwnedAccount(userId, accountId);
        YearMonth ym = parseOptionalMonth(monthParam);

        List<Transaction> rows = transactionRepository.findAll(
                TransactionSpecs.filter(accountId, ym, filterType, categoryId, q),
                Sort.by(Sort.Order.desc("txnDate"), Sort.Order.desc("id"))
        );

        StringBuilder sb = new StringBuilder("\uFEFF");
        sb.append("Date,Type,Category,Note,Amount (INR)\r\n");

        for (Transaction t : rows) {
            String cat = t.getCategory() != null ? t.getCategory().getCategoryname() : "";
            String note = t.getNote() != null ? t.getNote() : "";
            sb.append(csvCell(t.getTxnDate().toString())).append(',')
                    .append(csvCell(t.getType().name())).append(',')
                    .append(csvCell(safeExcelText(cat))).append(',')
                    .append(csvCell(safeExcelText(note))).append(',')
                    .append(t.getAmount().toPlainString())
                    .append("\r\n");
        }
        return sb.toString();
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

    @Transactional(readOnly = true)
    public CategoryChartResponse getCategoryChart(Long userId, Long accountId, String monthParam) {
        accountService.getOwnedAccount(userId, accountId);
        YearMonth ym = parseMonthOrCurrent(monthParam);

        List<Object[]> rows = transactionRepository.sumDebitsByCategory(
                accountId, ym.atDay(1), ym.atEndOfMonth());

        BigDecimal totalSpent = rows.stream()
                .map(r -> toBigDecimal(r[2]))
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        List<CategorySliceResponse> slices = new ArrayList<>();
        for (Object[] row : rows) {
            Long catId = (Long) row[0];
            String catName = (String) row[1];
            BigDecimal amount = toBigDecimal(row[2]);

            BigDecimal pct = totalSpent.compareTo(BigDecimal.ZERO) > 0
                    ? amount.multiply(BigDecimal.valueOf(100))
                    .divide(totalSpent, 1, RoundingMode.HALF_UP)
                    : BigDecimal.ZERO;

            slices.add(new CategorySliceResponse(catId, catName, amount, pct));
        }

        return new CategoryChartResponse(accountId, ym.toString(), totalSpent, slices);
    }


    // --- Helpers ---

    private Category resolveCategory(Long userId, TransactionType type, Long categoryId) {
        if (type == TransactionType.CREDIT) {
            return null;
        }
        if (categoryId == null) {
            throw new BadRequestException("Category is required for an expense");
        }
        return categoryRepository.findAvailableById(categoryId, userId)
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

    private String safeExcelText(String val) {
        if (!val.isEmpty() && "=+-@".indexOf(val.charAt(0)) >= 0) {
            return "'" + val;
        }
        return val;
    }

    private String csvCell(String val) {
        return "\"" + val.replace("\"", "\"\"") + "\"";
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
                t.getCreatedAt(),
                t.isTransfer()
        );
    }
}