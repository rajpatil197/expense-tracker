package com.expensetracker.backend.controller;

import com.expensetracker.backend.dto.CategoryResponse;
import com.expensetracker.backend.repository.CategoryRepository;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/categories")
public class CategoryController {

    private final CategoryRepository categoryRepository;

    public CategoryController(CategoryRepository categoryRepository) {
        this.categoryRepository = categoryRepository;
    }

    @GetMapping
    public List<CategoryResponse> listCategories() {
        return categoryRepository.findAllByOrderByIdAsc().stream()
                .map(c -> new CategoryResponse(c.getId(), c.getCategoryname(),c.getDescription()))
                .toList();
    }
}