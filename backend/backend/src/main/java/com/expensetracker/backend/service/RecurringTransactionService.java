package com.expensetracker.backend.service;

import com.expensetracker.backend.dto.RecurringRequest;
import com.expensetracker.backend.dto.RecurringResponse;
import com.expensetracker.backend.entity.*;
import com.expensetracker.backend.exception.BadRequestException;
import com.expensetracker.backend.exception.ResourceNotFoundException;
import com.expensetracker.backend.repository.*;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;

@Service
public class RecurringTransactionService {

    private final RecurringTransactionRepository recurringRepository;
    private final TransactionRepository transactionRepository;
    private final CategoryRepository categoryRepository;
    private final AccountService accountService;
    private final UserRepository userRepository;

    public RecurringTransactionService(
            RecurringTransactionRepository recurringRepository,
            TransactionRepository transactionRepository,
            CategoryRepository categoryRepository,
            AccountService accountService,
            UserRepository userRepository) {
        this.recurringRepository = recurringRepository;
        this.transactionRepository = transactionRepository;
        this.categoryRepository = categoryRepository;
        this.accountService = accountService;
        this.userRepository = userRepository;
    }

    @Transactional
    public List<RecurringResponse> listForUser(Long userId) {
        processDueForUser(userId);
        return recurringRepository.findByUserIdOrderByNextRunDateAscIdDesc(userId).stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional
    public RecurringResponse create(Long userId, RecurringRequest req) {
        BankAccount account = accountService.getOwnedAccount(userId, req.accountId());
        if (req.endDate() != null && req.endDate().isBefore(req.nextRunDate())) {
            throw new BadRequestException("End date cannot be before start date");
        }

        Category category = null;
        if (req.type() == TransactionType.DEBIT) {
            if (req.categoryId() == null) {
                throw new BadRequestException("Category is required for a recurring expense");
            }
            category = categoryRepository.findAvailableById(req.categoryId(), userId)
                    .orElseThrow(() -> new BadRequestException("Invalid category"));
        }

        RecurringTransaction rule = new RecurringTransaction();
        rule.setUser(userRepository.getReferenceById(userId));
        rule.setAccount(account);
        rule.setType(req.type());
        rule.setAmount(req.amount());
        rule.setCategory(category);
        rule.setNote(req.note() != null && !req.note().isBlank() ? req.note().trim() : null);
        rule.setFrequency(req.frequency());
        rule.setNextRunDate(req.nextRunDate());
        rule.setEndDate(req.endDate());
        rule.setActive(true);

        RecurringTransaction saved = recurringRepository.save(rule);
        executeRuleIfDue(saved, LocalDate.now());
        return toResponse(saved);
    }

    @Transactional
    public RecurringResponse toggleActive(Long userId, Long id) {
        RecurringTransaction rule = recurringRepository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Recurring rule not found"));
        rule.setActive(!rule.isActive());
        return toResponse(recurringRepository.save(rule));
    }

    @Transactional
    public void delete(Long userId, Long id) {
        RecurringTransaction rule = recurringRepository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Recurring rule not found"));
        recurringRepository.delete(rule);
    }

    @Transactional
    public void processDueForUser(Long userId) {
        LocalDate today = LocalDate.now();
        for (RecurringTransaction rule : recurringRepository
                .findByUserIdAndActiveTrueAndNextRunDateLessThanEqual(userId, today)) {
            executeRuleIfDue(rule, today);
        }
    }

    @Scheduled(cron = "0 5 0 * * *")
    @Transactional
    public void processAllDueScheduled() {
        LocalDate today = LocalDate.now();
        for (RecurringTransaction rule : recurringRepository
                .findByActiveTrueAndNextRunDateLessThanEqual(today)) {
            executeRuleIfDue(rule, today);
        }
    }

    private void executeRuleIfDue(RecurringTransaction rule, LocalDate today) {
        int guard = 0;
        while (rule.isActive() && !rule.getNextRunDate().isAfter(today) && guard < 60) {
            if (rule.getEndDate() != null && rule.getNextRunDate().isAfter(rule.getEndDate())) {
                rule.setActive(false);
                break;
            }

            Transaction txn = new Transaction();
            txn.setAccount(rule.getAccount());
            txn.setType(rule.getType());
            txn.setAmount(rule.getAmount());
            txn.setCategory(rule.getCategory());
            txn.setNote(rule.getNote() != null ? rule.getNote() : "Recurring (" + rule.getFrequency().name().toLowerCase() + ")");
            txn.setTxnDate(rule.getNextRunDate());
            transactionRepository.save(txn);

            LocalDate next = advanceDate(rule.getNextRunDate(), rule.getFrequency());
            rule.setNextRunDate(next);
            if (rule.getEndDate() != null && next.isAfter(rule.getEndDate())) {
                rule.setActive(false);
            }
            guard++;
        }
        recurringRepository.save(rule);
    }

    private LocalDate advanceDate(LocalDate current, RecurrenceFrequency freq) {
        return switch (freq) {
            case DAILY -> current.plusDays(1);
            case WEEKLY -> current.plusWeeks(1);
            case MONTHLY -> current.plusMonths(1);
            case YEARLY -> current.plusYears(1);
        };
    }

    private RecurringResponse toResponse(RecurringTransaction r) {
        return new RecurringResponse(
                r.getId(),
                r.getAccount().getId(),
                r.getAccount().getName(),
                r.getType(),
                r.getAmount(),
                r.getCategory() != null ? r.getCategory().getId() : null,
                r.getCategory() != null ? r.getCategory().getCategoryname() : null,
                r.getNote(),
                r.getFrequency(),
                r.getNextRunDate(),
                r.getEndDate(),
                r.isActive()
        );
    }
}