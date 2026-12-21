package com.example.tourmanagement.controller;

import com.example.tourmanagement.dto.customtour.CustomTourDtos.PackageDto;
import com.example.tourmanagement.service.CustomTourService;
import com.example.tourmanagement.service.GarageStorageService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Map;
import java.util.Set;

@RestController
@RequestMapping("/api/custom-tours")
@RequiredArgsConstructor
public class CustomTourController {
    private final CustomTourService service;
    private final GarageStorageService storage;

    private static final Set<String> IMAGE_TYPES =
            Set.of("packages", "activities", "stays");

    @PostMapping(value = "/images", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public Map<String, String> uploadImage(@RequestParam("file") MultipartFile file,
                                           @RequestParam("type") String type) {
        if (!IMAGE_TYPES.contains(type))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "type must be one of " + IMAGE_TYPES);
        try {
            String key = storage.uploadImage(file, "custom-tours/" + type);
            return Map.of("key", key, "url", storage.getPublicUrl(key));
        } catch (IllegalArgumentException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, e.getMessage());
        }
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public PackageDto create(@RequestBody PackageDto req) { return service.create(req); }

    @PostMapping("/from-package/{tourId}")
    @ResponseStatus(HttpStatus.CREATED)
    public PackageDto fromPackage(@PathVariable Long tourId, @RequestBody PackageDto req) {
        return service.createFromPackage(tourId, req);
    }

    @GetMapping("/{id}")
    public PackageDto get(@PathVariable Long id) { return service.get(id); }

    @GetMapping("/company/{companyId}")
    public List<PackageDto> byCompany(@PathVariable Long companyId) { return service.byCompany(companyId); }

    @PutMapping("/{id}")
    public PackageDto update(@PathVariable Long id, @RequestBody PackageDto req) {
        return service.update(id, req);
    }

    @PostMapping("/{id}/status")
    public PackageDto status(@PathVariable Long id, @RequestParam String value) {
        return service.changeStatus(id, value);
    }

    @GetMapping("/code/{packageCode}")
    public ResponseEntity<PackageDto> getByPackageCode(
            @PathVariable String packageCode
    ) {
        return ResponseEntity.ok(
                service.getByPackageCode(packageCode)
        );
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) { service.delete(id); }
}