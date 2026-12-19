package com.expensetracker.backend.repository;

import com.expensetracker.backend.entity.Category;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface CategoryRepository extends JpaRepository<Category, Long> {
    List<Category> findAllByOrderByIdAsc();
    @Query("""
        SELECT c FROM Category c
        WHERE c.user IS NULL OR c.user.id = :userId
        ORDER BY c.user.id NULLS FIRST, LOWER(c.categoryname) ASC
    """)
    List<Category> findAllAvailableForUser(@Param("userId") Long userId);
    @Query("""
        SELECT c FROM Category c
        WHERE c.id = :categoryId AND (c.user IS NULL OR c.user.id = :userId)
    """)
    Optional<Category> findAvailableById(@Param("categoryId") Long categoryId, @Param("userId") Long userId);
    @Query("""
        SELECT COUNT(c) > 0 FROM Category c
        WHERE LOWER(c.categoryname) = LOWER(:name)
          AND (c.user IS NULL OR c.user.id = :userId)
    """)
    boolean existsForUserOrGlobal(@Param("name") String name, @Param("userId") Long userId);
    Optional<Category> findByIdAndUserId(Long id, Long userId);
}