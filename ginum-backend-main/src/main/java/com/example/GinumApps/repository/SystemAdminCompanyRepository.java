package com.example.GinumApps.repository;

import com.example.GinumApps.model.Company;
import com.example.GinumApps.enums.CompanyCategory;
import com.example.GinumApps.enums.CompanyRegistrationReviewStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.Repository;
import org.springframework.data.repository.query.Param;
import java.time.LocalDate;
import java.util.Optional;

public interface SystemAdminCompanyRepository extends Repository<Company, Integer> {
    interface CompanyRow {
        Integer getCompanyId();
        String getCompanyName();
        CompanyCategory getCompanyCategory();
        String getEmail();
        LocalDate getDateJoined();
        Boolean getActive();
        Boolean getEmailVerified();
        String getPackageName();
        CompanyRegistrationReviewStatus getRegistrationStatus();
    }

    String SUMMARY = """
            select c.companyId as companyId, c.companyName as companyName,
                   c.companyCategory as companyCategory, c.email as email,
                   c.dateJoined as dateJoined, c.status as active, c.emailVerified as emailVerified,
                   p.packageName as packageName, r.status as registrationStatus
            from Company c left join c.packageEntity p
            left join CompanyRegistrationReview r on r.company.companyId = c.companyId
            """;

    @Query(value = SUMMARY + " order by c.companyId desc", countQuery = "select count(c) from Company c")
    Page<CompanyRow> findSummaries(Pageable pageable);

    @Query(SUMMARY + " where c.companyId = :id")
    Optional<CompanyRow> findSummary(@Param("id") Integer id);

    boolean existsByCompanyIdAndStatusTrue(Integer companyId);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("update Company c set c.status = :active where c.companyId = :id and c.status = :expected")
    int changeStatus(@Param("id") Integer id, @Param("expected") Boolean expected,
                     @Param("active") Boolean active);
}
