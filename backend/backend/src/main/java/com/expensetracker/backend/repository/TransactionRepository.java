package com.expensetracker.backend.repository;

import com.expensetracker.backend.entity.Transaction;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface TransactionRepository
        extends JpaRepository<Transaction, Long>, JpaSpecificationExecutor<Transaction> {

    Optional<Transaction> findByIdAndAccountUserIdAndDeletedAtIsNull(Long id, Long userId);

    Optional<Transaction> findByIdAndAccountUserIdAndDeletedAtIsNotNull(Long id, Long userId);

    List<Transaction> findByTransferGroupIdAndDeletedAtIsNull(UUID transferGroupId);

    List<Transaction> findByTransferGroupIdAndDeletedAtIsNotNull(UUID transferGroupId);

    boolean existsByCategoryId(Long categoryId);

    @Override
    @EntityGraph(attributePaths = {"category"})
    Page<Transaction> findAll(Specification<Transaction> spec, Pageable pageable);

    @Override
    @EntityGraph(attributePaths = {"category"})
    List<Transaction> findAll(Specification<Transaction> spec, Sort sort);

    @Query("""
        SELECT COALESCE(SUM(
            CASE WHEN t.type = com.expensetracker.backend.entity.TransactionType.CREDIT
                 THEN t.amount ELSE -t.amount END
        ), 0)
        FROM Transaction t
        WHERE t.account.id = :accountId
          AND t.deletedAt IS NULL
    """)
    BigDecimal calculateBalance(@Param("accountId") Long accountId);

    @Query("""
        SELECT t.account.id, COALESCE(SUM(
            CASE WHEN t.type = com.expensetracker.backend.entity.TransactionType.CREDIT
                 THEN t.amount ELSE -t.amount END
        ), 0)
        FROM Transaction t
        WHERE t.account.user.id = :userId
          AND t.deletedAt IS NULL
        GROUP BY t.account.id
    """)
    List<Object[]> calculateBalancesByUserId(@Param("userId") Long userId);

    @Query("""
        SELECT
            COALESCE(SUM(CASE WHEN t.type = com.expensetracker.backend.entity.TransactionType.CREDIT THEN t.amount ELSE 0 END), 0),
            COALESCE(SUM(CASE WHEN t.type = com.expensetracker.backend.entity.TransactionType.DEBIT  THEN t.amount ELSE 0 END), 0),
            COALESCE(SUM(CASE WHEN t.type = com.expensetracker.backend.entity.TransactionType.CREDIT THEN 1L ELSE 0L END), 0),
            COALESCE(SUM(CASE WHEN t.type = com.expensetracker.backend.entity.TransactionType.DEBIT  THEN 1L ELSE 0L END), 0)
        FROM Transaction t
        WHERE t.account.id = :accountId
          AND t.txnDate BETWEEN :startDate AND :endDate
          AND t.deletedAt IS NULL
          AND t.transfer = false
    """)
    List<Object[]> aggregateByDateRange(
            @Param("accountId") Long accountId,
            @Param("startDate") LocalDate startDate,
            @Param("endDate") LocalDate endDate);

    @Query("""
        SELECT t.category.id, t.category.categoryname, SUM(t.amount)
        FROM Transaction t
        WHERE t.account.id = :accountId
          AND t.type = com.expensetracker.backend.entity.TransactionType.DEBIT
          AND t.txnDate BETWEEN :startDate AND :endDate
          AND t.category IS NOT NULL
          AND t.deletedAt IS NULL
          AND t.transfer = false
        GROUP BY t.category.id, t.category.categoryname
        ORDER BY SUM(t.amount) DESC
    """)
    List<Object[]> sumDebitsByCategory(
            @Param("accountId") Long accountId,
            @Param("startDate") LocalDate startDate,
            @Param("endDate") LocalDate endDate);

    @Query(value = """
        SELECT TO_CHAR(txn_date, 'YYYY-MM') AS ym,
               COALESCE(SUM(CASE WHEN type = 'CREDIT' THEN amount ELSE 0 END), 0) AS credited,
               COALESCE(SUM(CASE WHEN type = 'DEBIT'  THEN amount ELSE 0 END), 0) AS debited
        FROM transactions
        WHERE account_id = :accountId
          AND txn_date BETWEEN :startDate AND :endDate
          AND deleted_at IS NULL
          AND is_transfer = FALSE
        GROUP BY TO_CHAR(txn_date, 'YYYY-MM')
        ORDER BY ym ASC
    """, nativeQuery = true)
    List<Object[]> aggregateMonthlyChart(
            @Param("accountId") Long accountId,
            @Param("startDate") LocalDate startDate,
            @Param("endDate") LocalDate endDate);
}