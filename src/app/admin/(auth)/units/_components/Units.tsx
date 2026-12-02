"use client";

import { Pagination } from "@/components/ui/pagination";
import { useMemo, useState } from "react";
import { UnitsFilter } from "./UnitsFilter";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { UnitsTable } from "./UnitsTable";
import { useUnitsFilterStore } from "@/lib/store/stores/units-store";
import {
  useUnits,
  UseUnitsSearchParams,
} from "@/app/admin/_hooks/apis/useUnits";
import {
  AdminListBody,
  AdminListSummary,
  AdminPageHeader,
  listCountText,
} from "@/app/admin/_components/AdminPage";
import { UnitCreateModal } from "./UnitCreateModal";
import { EXAM_ENABLED } from "@/utils/features";

const Units = () => {
  const store = useUnitsFilterStore();
  const [openCreateModal, setOpenCreateModal] = useState(false);

  const apiParams = useMemo(() => {
    const params: UseUnitsSearchParams = {
      page: store.page,
      limit: store.pageSize,
    };

    if (store.searchQuery.trim()) {
      params.keyword = store.searchQuery.trim();
    }

    return params;
  }, [store.searchQuery, store.page, store.pageSize]);

  const { units, totalCount, isLoading, error } = useUnits(apiParams);
  const hasFilter = Boolean(store.searchQuery.trim());

  return (
    <>
      <UnitCreateModal
        open={openCreateModal}
        onOpenChange={setOpenCreateModal}
      />

      <AdminPageHeader
        title="능력단위 관리"
        description={
          EXAM_ENABLED
            ? "문제를 담는 묶음이에요. 문제는 능력단위 안에 등록하고, 능력단위는 시험에 묶어요."
            : "문제를 담는 묶음이에요. 문제는 능력단위 안에 등록해요."
        }
      >
        <Button type="button" onClick={() => setOpenCreateModal(true)}>
          <Plus aria-hidden="true" />
          능력단위 등록
        </Button>
      </AdminPageHeader>

      <UnitsFilter />

      <AdminListBody>
        <AdminListSummary
          text={listCountText({
            isLoading,
            error,
            totalCount,
            label: "능력단위",
          })}
          onReset={hasFilter ? store.clearAll : undefined}
        />
        <UnitsTable items={units} isLoading={isLoading} />
      </AdminListBody>

      <Pagination
        totalCount={totalCount}
        isLoading={isLoading}
        useStore={useUnitsFilterStore}
      />
    </>
  );
};

export default Units;
