package com.example.GinumApps.repository;

import com.example.GinumApps.model.AppUser;
import com.example.GinumApps.enums.CompanyRegistrationReviewStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.Repository;
import org.springframework.data.repository.query.Param;
import java.util.Optional;

public interface SystemAdminUserRepository extends Repository<AppUser, Integer> {
    interface UserRow {
        Integer getUserId();
        String getEmail();
        String getRole();
        Integer getCompanyId();
        String getCompanyName();
        Boolean getSuspended();
        Boolean getCompanyActive();
        CompanyRegistrationReviewStatus getRegistrationStatus();
    }

    String SUMMARY = """
            select u.id as userId, u.email as email, u.role as role,
                   c.companyId as companyId, c.companyName as companyName,
                   u.systemAdminSuspended as suspended, c.status as companyActive,
                   r.status as registrationStatus
            from AppUser u left join u.company c
            left join CompanyRegistrationReview r on r.company.companyId = c.companyId
            """;

    @Query(value = SUMMARY + " order by u.id desc", countQuery = "select count(u) from AppUser u")
    Page<UserRow> findSummaries(Pageable pageable);

    @Query(SUMMARY + " where u.id = :id")
    Optional<UserRow> findSummary(@Param("id") Integer id);

    // Only the individual administrator-controlled flag is updated. Null is equivalent to false.
    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query(value = "update app_user set system_admin_suspended = :suspended where id = :id and coalesce(system_admin_suspended, 0) = :expected", nativeQuery = true)
    int changeStatus(@Param("id") Integer id, @Param("expected") int expected,
                     @Param("suspended") int suspended);
}
