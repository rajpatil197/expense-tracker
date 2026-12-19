package com.expensetracker.backend.dto;

public record CategoryResponse(Long id, String name, String description ,boolean custom) {}