package com.example.GinumApps.model;

import com.example.GinumApps.enums.DemoRequestStatus;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;
import java.time.Instant;
import java.time.LocalDate;

@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "demo_requests")
public class DemoRequest {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Version
    private Long version;

    @Column(nullable = false, length = 150)
    private String companyName;

    @Column(nullable = false, length = 150)
    private String contactName;

    @Column(nullable = false, length = 254)
    private String email;

    @Column(nullable = false)
    private LocalDate requestedDate;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private DemoRequestStatus status = DemoRequestStatus.PENDING;

    @Column(length = 1000)
    private String rejectionReason;

    @Column(length = 254)
    private String reviewedBy;

    private Instant reviewedAt;
}
