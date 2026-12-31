package com.expensetracker.backend.controller;

import com.expensetracker.backend.dto.RecurringRequest;
import com.expensetracker.backend.dto.RecurringResponse;
import com.expensetracker.backend.security.AuthenticatedUser;
import com.expensetracker.backend.service.RecurringTransactionService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/recurring")
public class RecurringController {

    private final RecurringTransactionService recurringService;

    public RecurringController(RecurringTransactionService recurringService) {
        this.recurringService = recurringService;
    }

    @GetMapping
    public List<RecurringResponse> list(@AuthenticationPrincipal AuthenticatedUser user) {
        return recurringService.listForUser(user.getId());
    }

    @PostMapping
    public ResponseEntity<RecurringResponse> create(
            @AuthenticationPrincipal AuthenticatedUser user,
            @Valid @RequestBody RecurringRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(recurringService.create(user.getId(), request));
    }

    @PutMapping("/{id}/toggle")
    public RecurringResponse toggle(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable Long id) {
        return recurringService.toggleActive(user.getId(), id);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable Long id) {
        recurringService.delete(user.getId(), id);
    }
}