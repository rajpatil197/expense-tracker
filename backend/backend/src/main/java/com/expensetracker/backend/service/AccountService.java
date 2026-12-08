package com.expensetracker.backend.service;

import com.expensetracker.backend.dto.AccountRequest;
import com.expensetracker.backend.dto.AccountResponse;
import com.expensetracker.backend.entity.*;
import com.expensetracker.backend.exception.DuplicateResourceException;
import com.expensetracker.backend.exception.ResourceNotFoundException;
import com.expensetracker.backend.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
public class AccountService {

    private final BankAccountRepository accountRepository;
    private final TransactionRepository transactionRepository;
    private final UserRepository userRepository;

    public AccountService(
            BankAccountRepository accountRepository,
            TransactionRepository transactionRepository,
            UserRepository userRepository) {
        this.accountRepository = accountRepository;
        this.transactionRepository = transactionRepository;
        this.userRepository = userRepository;
    }

    @Transactional(readOnly = true)
    public List<AccountResponse> listMyAccounts(Long userId) {
        List<BankAccount> accounts = accountRepository.findByUserIdOrderByCreatedAtAscIdAsc(userId);

        Map<Long, BigDecimal> balances = new HashMap<>();
        for (Object[] row : transactionRepository.calculateBalancesByUserId(userId)) {
            balances.put((Long) row[0], (BigDecimal) row[1]);
        }

        return accounts.stream()
                .map(acc -> new AccountResponse(
                        acc.getId(),
                        acc.getName(),
                        balances.getOrDefault(acc.getId(), BigDecimal.ZERO),
                        acc.getCreatedAt()))
                .toList();
    }

    @Transactional
    public AccountResponse createAccount(Long userId, AccountRequest request) {
        String trimmedName = request.name().trim();
        if (accountRepository.existsByUserIdAndNameIgnoreCase(userId, trimmedName)) {
            throw new DuplicateResourceException("You already have an account named '" + trimmedName + "'");
        }

        User owner = userRepository.getReferenceById(userId);
        BankAccount account = new BankAccount();
        account.setUser(owner);
        account.setName(trimmedName);
        BankAccount saved = accountRepository.save(account);

        BigDecimal initialBalance = BigDecimal.ZERO;
        if (request.openingBalance() != null && request.openingBalance().compareTo(BigDecimal.ZERO) > 0) {
            Transaction openingTxn = new Transaction();
            openingTxn.setAccount(saved);
            openingTxn.setType(TransactionType.CREDIT);
            openingTxn.setAmount(request.openingBalance());
            openingTxn.setNote("Opening balance");
            openingTxn.setTxnDate(LocalDate.now());
            transactionRepository.save(openingTxn);
            initialBalance = request.openingBalance();
        }

        return new AccountResponse(saved.getId(), saved.getName(), initialBalance, saved.getCreatedAt());
    }

    @Transactional
    public AccountResponse renameAccount(Long userId, Long accountId, AccountRequest request) {
        BankAccount account = getOwnedAccount(userId, accountId);
        String trimmedName = request.name().trim();

        if (accountRepository.existsByUserIdAndNameIgnoreCaseAndIdNot(userId, trimmedName, accountId)) {
            throw new DuplicateResourceException("You already have an account named '" + trimmedName + "'");
        }

        account.setName(trimmedName);
        BankAccount saved = accountRepository.save(account);
        BigDecimal balance = transactionRepository.calculateBalance(saved.getId());

        return new AccountResponse(saved.getId(), saved.getName(), balance, saved.getCreatedAt());
    }

    @Transactional
    public void deleteAccount(Long userId, Long accountId) {
        BankAccount account = getOwnedAccount(userId, accountId);
        accountRepository.delete(account);
    }

    public BankAccount getOwnedAccount(Long userId, Long accountId) {
        return accountRepository.findByIdAndUserId(accountId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Bank account not found"));
    }
}