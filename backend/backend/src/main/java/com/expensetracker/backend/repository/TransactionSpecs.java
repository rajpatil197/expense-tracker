package com.expensetracker.backend.repository;

import com.expensetracker.backend.dto.TransactionFilterType;
import com.expensetracker.backend.entity.Transaction;
import com.expensetracker.backend.entity.TransactionType;
import jakarta.persistence.criteria.*;
import org.springframework.data.jpa.domain.Specification;

import java.time.LocalDate;
import java.time.YearMonth;
import java.util.ArrayList;
import java.util.List;

public final class TransactionSpecs {

    private TransactionSpecs() {}

    public static Specification<Transaction> filter(
            Long accountId,
            YearMonth month,
            TransactionFilterType filterType,
            Long categoryId,
            String searchQuery) {
        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            predicates.add(cb.equal(root.get("account").get("id"), accountId));
            predicates.add(cb.isNull(root.get("deletedAt")));

            if (month != null) {
                LocalDate start = month.atDay(1);
                LocalDate end = month.atEndOfMonth();
                predicates.add(cb.between(root.get("txnDate"), start, end));
            }

            if (filterType == TransactionFilterType.CREDIT) {
                predicates.add(cb.equal(root.get("type"), TransactionType.CREDIT));
            } else if (filterType == TransactionFilterType.DEBIT) {
                predicates.add(cb.equal(root.get("type"), TransactionType.DEBIT));
            }

            if (categoryId != null) {
                predicates.add(cb.equal(root.get("category").get("id"), categoryId));
            }

            if (searchQuery != null && !searchQuery.isBlank()) {
                String pattern = "%" + searchQuery.trim().toLowerCase() + "%";
                Join<Object, Object> catJoin = root.join("category", JoinType.LEFT);
                predicates.add(cb.or(
                        cb.like(cb.lower(cb.coalesce(root.get("note"), "")), pattern),
                        cb.like(cb.lower(cb.coalesce(catJoin.get("categoryname"), "")), pattern)
                ));
            }

            return cb.and(predicates.toArray(new Predicate[0]));
        };
    }
}