package com.example.GinumApps.model;

import com.example.GinumApps.enums.CompanyRegistrationReviewStatus;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import java.time.Instant;

@Getter
@Setter
@Entity
@Table(name = "company_registration_review")
public class CompanyRegistrationReview {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Version
    private Long version;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "company_id", nullable = false, unique = true)
    private Company company;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private CompanyRegistrationReviewStatus status = CompanyRegistrationReviewStatus.PENDING;

    @Column(nullable = false)
    private Instant requestedAt;

    @Column(length = 1000)
    private String rejectionReason;

    @Column(length = 254)
    private String reviewedBy;

    private Instant reviewedAt;
}
