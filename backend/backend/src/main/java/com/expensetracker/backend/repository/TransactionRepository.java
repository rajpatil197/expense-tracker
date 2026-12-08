package com.expensetracker.backend.repository;

import com.expensetracker.backend.entity.Transaction;
import com.expensetracker.backend.entity.TransactionType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface TransactionRepository extends JpaRepository<Transaction, Long> {

    Optional<Transaction> findByIdAndAccountUserId(Long id, Long userId);

    @Query("""
        SELECT COALESCE(SUM(
            CASE WHEN t.type = com.expensetracker.backend.entity.TransactionType.CREDIT
                 THEN t.amount ELSE -t.amount END
        ), 0)
        FROM Transaction t
        WHERE t.account.id = :accountId
    """)
    BigDecimal calculateBalance(@Param("accountId") Long accountId);

    @Query("""
        SELECT t.account.id, COALESCE(SUM(
            CASE WHEN t.type = com.expensetracker.backend.entity.TransactionType.CREDIT
                 THEN t.amount ELSE -t.amount END
        ), 0)
        FROM Transaction t
        WHERE t.account.user.id = :userId
        GROUP BY t.account.id
    """)
    List<Object[]> calculateBalancesByUserId(@Param("userId") Long userId);

    // --- Paginated History (newest first: txn_date DESC, id DESC) ---

    @EntityGraph(attributePaths = {"category"})
    Page<Transaction> findByAccountIdOrderByTxnDateDescIdDesc(Long accountId, Pageable pageable);

    @EntityGraph(attributePaths = {"category"})
    Page<Transaction> findByAccountIdAndTypeOrderByTxnDateDescIdDesc(
            Long accountId, TransactionType type, Pageable pageable);

    @EntityGraph(attributePaths = {"category"})
    Page<Transaction> findByAccountIdAndTxnDateBetweenOrderByTxnDateDescIdDesc(
            Long accountId, LocalDate startDate, LocalDate endDate, Pageable pageable);

    @EntityGraph(attributePaths = {"category"})
    Page<Transaction> findByAccountIdAndTypeAndTxnDateBetweenOrderByTxnDateDescIdDesc(
            Long accountId, TransactionType type, LocalDate startDate, LocalDate endDate, Pageable pageable);

    // --- Totals (returns [sumCredit, sumDebit, countCredit, countDebit]) ---

    @Query("""
        SELECT
            COALESCE(SUM(CASE WHEN t.type = com.expensetracker.backend.entity.TransactionType.CREDIT THEN t.amount ELSE 0 END), 0),
            COALESCE(SUM(CASE WHEN t.type = com.expensetracker.backend.entity.TransactionType.DEBIT  THEN t.amount ELSE 0 END), 0),
            COALESCE(SUM(CASE WHEN t.type = com.expensetracker.backend.entity.TransactionType.CREDIT THEN 1L ELSE 0L END), 0),
            COALESCE(SUM(CASE WHEN t.type = com.expensetracker.backend.entity.TransactionType.DEBIT  THEN 1L ELSE 0L END), 0)
        FROM Transaction t
        WHERE t.account.id = :accountId
    """)
    List<Object[]> aggregateAllMonths(@Param("accountId") Long accountId);

    @Query("""
        SELECT
            COALESCE(SUM(CASE WHEN t.type = com.expensetracker.backend.entity.TransactionType.CREDIT THEN t.amount ELSE 0 END), 0),
            COALESCE(SUM(CASE WHEN t.type = com.expensetracker.backend.entity.TransactionType.DEBIT  THEN t.amount ELSE 0 END), 0),
            COALESCE(SUM(CASE WHEN t.type = com.expensetracker.backend.entity.TransactionType.CREDIT THEN 1L ELSE 0L END), 0),
            COALESCE(SUM(CASE WHEN t.type = com.expensetracker.backend.entity.TransactionType.DEBIT  THEN 1L ELSE 0L END), 0)
        FROM Transaction t
        WHERE t.account.id = :accountId
          AND t.txnDate BETWEEN :startDate AND :endDate
    """)
    List<Object[]> aggregateByDateRange(
            @Param("accountId") Long accountId,
            @Param("startDate") LocalDate startDate,
            @Param("endDate") LocalDate endDate);

    // --- 6-Month Chart (PostgreSQL native SQL for fast monthly grouping) ---

    @Query(value = """
        SELECT TO_CHAR(txn_date, 'YYYY-MM') AS ym,
               COALESCE(SUM(CASE WHEN type = 'CREDIT' THEN amount ELSE 0 END), 0) AS credited,
               COALESCE(SUM(CASE WHEN type = 'DEBIT'  THEN amount ELSE 0 END), 0) AS debited
        FROM transactions
        WHERE account_id = :accountId
          AND txn_date BETWEEN :startDate AND :endDate
        GROUP BY TO_CHAR(txn_date, 'YYYY-MM')
        ORDER BY ym ASC
    """, nativeQuery = true)
    List<Object[]> aggregateMonthlyChart(
            @Param("accountId") Long accountId,
            @Param("startDate") LocalDate startDate,
            @Param("endDate") LocalDate endDate);
}