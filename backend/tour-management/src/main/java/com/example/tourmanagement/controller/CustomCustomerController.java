package com.example.tourmanagement.controller;

import com.example.tourmanagement.dto.customtour.CustomTourDtos.CustomerDto;
import com.example.tourmanagement.dto.customtour.CustomTourDtos.NoteRequest;
import com.example.tourmanagement.dto.customtour.CustomTourDtos.StatusRequest;
import com.example.tourmanagement.service.CustomCustomerService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/custom-customers")
@RequiredArgsConstructor
public class CustomCustomerController {
    private final CustomCustomerService service;

    @PostMapping
    public ResponseEntity<CustomerDto> create(@RequestBody CustomerDto dto) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.create(dto));
    }

    @GetMapping("/{id}")
    public CustomerDto get(@PathVariable Long id) {
        return service.getById(id);
    }

    @GetMapping("/company/{companyId}")
    public List<CustomerDto> byCompany(@PathVariable Long companyId) {
        return service.getByCompanyId(companyId);
    }

    @GetMapping("/tour-package/{tourPackageId}")
    public List<CustomerDto> byTourPackage(@PathVariable Long tourPackageId) {
        return service.getByTourPackageId(tourPackageId);
    }

    @GetMapping("/custom-package/{customPackageId}")
    public CustomerDto byCustomPackage(@PathVariable Long customPackageId) {
        return service.getByCustomPackageId(customPackageId);
    }

    @PutMapping("/{id}")
    public CustomerDto update(@PathVariable Long id, @RequestBody CustomerDto dto) {
        return service.update(id, dto);
    }

    @PutMapping("/{id}/status")
    public CustomerDto changeStatus(@PathVariable Long id, @RequestBody StatusRequest req) {
        return service.changeStatus(id, req.getStatus());
    }

    @PostMapping("/{id}/notes")
    public CustomerDto addNotes(@PathVariable Long id, @RequestBody NoteRequest req) {
        List<String> all = new java.util.ArrayList<>();
        if (req.getNote() != null) all.add(req.getNote());
        if (req.getNotes() != null) all.addAll(req.getNotes());
        return service.addNotes(id, all);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        service.delete(id);
        return ResponseEntity.noContent().build();
    }
}