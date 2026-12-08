package com.example.GinumApps.repository;

import com.example.GinumApps.model.Item;
import com.example.GinumApps.enums.ItemType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.Repository;
import org.springframework.data.repository.query.Param;
import java.math.BigDecimal;
import java.util.Optional;

public interface SystemAdminItemRepository extends Repository<Item, Long> {
    interface ItemRow {
        Long getItemId();
        String getItemCode();
        String getName();
        String getCategory();
        ItemType getItemType();
        Integer getCompanyId();
        String getCompanyName();
        BigDecimal getCurrentStock();
        String getUnit();
        Boolean getActive();
    }

    String SUMMARY = """
            select i.itemId as itemId, i.itemCode as itemCode, i.name as name,
                   i.category as category, i.itemType as itemType,
                   c.companyId as companyId, c.companyName as companyName,
                   i.currentStock as currentStock, i.unit as unit, i.active as active
            from Item i join i.company c
            """;

    @Query(value = SUMMARY + " order by i.itemId desc", countQuery = "select count(i) from Item i join i.company c")
    Page<ItemRow> findSummaries(Pageable pageable);

    @Query(SUMMARY + " where i.itemId = :id")
    Optional<ItemRow> findSummary(@Param("id") Long id);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("update Item i set i.active = :active where i.itemId = :id and i.active = :expected")
    int changeStatus(@Param("id") Long id, @Param("expected") Boolean expected,
                     @Param("active") Boolean active);
}
