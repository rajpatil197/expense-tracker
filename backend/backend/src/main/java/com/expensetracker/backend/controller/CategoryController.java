package com.expensetracker.backend.controller;

import com.expensetracker.backend.dto.CategoryRequest;
import com.expensetracker.backend.dto.CategoryResponse;
import com.expensetracker.backend.entity.Category;
import com.expensetracker.backend.exception.BadRequestException;
import com.expensetracker.backend.exception.DuplicateResourceException;
import com.expensetracker.backend.exception.ResourceNotFoundException;
import com.expensetracker.backend.repository.CategoryRepository;
import com.expensetracker.backend.repository.TransactionRepository;
import com.expensetracker.backend.repository.UserRepository;
import com.expensetracker.backend.security.AuthenticatedUser;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/categories")
public class CategoryController {

    private final CategoryRepository categoryRepository;
    private final UserRepository userRepository;
    private final TransactionRepository transactionRepository;

    public CategoryController(
            CategoryRepository categoryRepository,
            UserRepository userRepository,
            TransactionRepository transactionRepository) {
        this.categoryRepository = categoryRepository;
        this.userRepository = userRepository;
        this.transactionRepository = transactionRepository;
    }

    @GetMapping
    public List<CategoryResponse> listCategories(@AuthenticationPrincipal AuthenticatedUser user) {
        return categoryRepository.findAllAvailableForUser(user.getId()).stream()
                .map(c -> new CategoryResponse(c.getId(), c.getCategoryname(), c.getDescription(), c.getUser() != null))
                .toList();
    }

    @PostMapping
    @Transactional
    public ResponseEntity<CategoryResponse> createCategory(
            @AuthenticationPrincipal AuthenticatedUser user,
            @Valid @RequestBody CategoryRequest req) {
        String name = req.name().trim();
        if (categoryRepository.existsForUserOrGlobal(name, user.getId())) {
            throw new DuplicateResourceException("Category '" + name + "' already exists");
        }

        Category category = new Category();
        category.setUser(userRepository.getReferenceById(user.getId()));
        category.setCategoryname(name);
        category.setDescription(req.description() != null ? req.description().trim() : null);

        Category saved = categoryRepository.save(category);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(new CategoryResponse(saved.getId(), saved.getCategoryname(), saved.getDescription(), true));
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Transactional
    public void deleteCustomCategory(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable Long id) {
        Category category = categoryRepository.findByIdAndUserId(id, user.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Custom category not found"));

        if (transactionRepository.existsByCategoryId(id)) {
            throw new BadRequestException("Cannot delete a category that is used by existing transactions");
        }
        categoryRepository.delete(category);
    }
}