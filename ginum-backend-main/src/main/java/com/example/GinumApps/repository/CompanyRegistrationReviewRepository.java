package com.example.GinumApps.repository;

import com.example.GinumApps.enums.CompanyRegistrationReviewStatus;
import com.example.GinumApps.model.CompanyRegistrationReview;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CompanyRegistrationReviewRepository extends JpaRepository<CompanyRegistrationReview, Long> {
    boolean existsByCompany_CompanyIdAndStatusNot(Integer companyId, CompanyRegistrationReviewStatus status);
}
