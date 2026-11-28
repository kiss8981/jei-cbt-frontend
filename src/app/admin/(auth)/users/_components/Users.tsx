"use client";

import { useMemo } from "react";
import { Pagination } from "@/components/ui/pagination";
import { useUsers } from "@/app/admin/_hooks/apis/useUsers";
import { useUsersFilterStore } from "@/lib/store/stores/users-store";
import {
  AdminListBody,
  AdminListSummary,
  AdminPageHeader,
  listCountText,
} from "@/app/admin/_components/AdminPage";
import { UsersFilter } from "./UsersFilter";
import { UsersTable } from "./UsersTable";

export default function Users() {
  const store = useUsersFilterStore();
  const params = useMemo(
    () => ({
      page: store.page,
      limit: store.pageSize,
      keyword: store.searchQuery.trim() || undefined,
    }),
    [store.page, store.pageSize, store.searchQuery]
  );
  const { users, totalCount, isLoading, error } = useUsers(params);
  const hasFilter = Boolean(store.searchQuery.trim());

  return (
    <>
      <AdminPageHeader
        title="회원 조회"
        description="가입한 학생을 이름이나 전화번호로 찾아봐요."
      />
      <UsersFilter />
      <AdminListBody>
        <AdminListSummary
          text={listCountText({
            isLoading,
            error,
            totalCount,
            label: "회원",
            counter: "명",
          })}
          onReset={hasFilter ? store.clearAll : undefined}
        />
        <UsersTable items={users} isLoading={isLoading} />
      </AdminListBody>
      <Pagination
        totalCount={totalCount}
        isLoading={isLoading}
        useStore={useUsersFilterStore}
      />
    </>
  );
}
