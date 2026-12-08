package com.example.GinumApps.repository;

import com.example.GinumApps.model.Company;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.Repository;
import org.springframework.data.repository.query.Param;
import java.util.Date;

public interface SystemAdminSubscriptionRepository extends Repository<Company, Integer> {
    interface SubscriptionRow {
        Integer getCompanyId();
        String getCompanyName();
        String getEmail();
        Integer getPackageId();
        String getPackageName();
        Boolean getCompanyActive();
        Date getExpiryDate();
    }

    @Query(value = """
            select c.companyId as companyId, c.companyName as companyName,
                   c.email as email, p.id as packageId, p.packageName as packageName,
                   c.status as companyActive, c.subscriptionExpiryDate as expiryDate
            from Company c left join c.packageEntity p order by c.companyId desc
            """, countQuery = "select count(c) from Company c")
    Page<SubscriptionRow> findSummaries(Pageable pageable);

    @Query("select count(c) from Company c where c.subscriptionExpiryDate is null")
    long countNotSet();

    @Query("select count(c) from Company c where c.subscriptionExpiryDate <= :now")
    long countExpired(@Param("now") Date now);

    @Query("select count(c) from Company c where c.subscriptionExpiryDate > :now and c.subscriptionExpiryDate <= :soon")
    long countExpiringSoon(@Param("now") Date now, @Param("soon") Date soon);

    @Query("select count(c) from Company c where c.subscriptionExpiryDate > :soon")
    long countCurrent(@Param("soon") Date soon);
}
