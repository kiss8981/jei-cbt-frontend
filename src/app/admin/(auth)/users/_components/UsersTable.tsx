import { TableCell, TableRow } from "@/components/ui/table";
import { GetUserListAdminDto } from "@/lib/http/apis/dtos/admin/user/get-user-list.admin.dto";
import dayjs from "dayjs";
import {
  AdminTable,
  adminCellClass,
  adminRowClass,
  type AdminColumn,
} from "@/app/admin/_components/AdminTable";

const COLUMNS: readonly AdminColumn[] = [
  { key: "id", header: "회원번호", className: "w-24" },
  { key: "name", header: "이름" },
  { key: "phone", header: "전화번호" },
  { key: "createdAt", header: "가입일", className: "w-44" },
];

export function UsersTable({
  items,
  isLoading,
}: {
  items: GetUserListAdminDto[];
  isLoading: boolean;
}) {
  return (
    <AdminTable
      columns={COLUMNS}
      isLoading={isLoading}
      isEmpty={items.length === 0}
      emptyText="일치하는 회원이 없어요."
    >
      {items.map(item => (
        <TableRow key={item.id} className={adminRowClass}>
          <TableCell className={adminCellClass(0)}>{item.id}</TableCell>
          <TableCell className={adminCellClass(1)}>{item.name}</TableCell>
          <TableCell className={adminCellClass(2, "tabular-nums")}>
            {item.phone}
          </TableCell>
          <TableCell className={adminCellClass(3, "tabular-nums")}>
            {dayjs(item.createdAt).format("YYYY-MM-DD HH:mm")}
          </TableCell>
        </TableRow>
      ))}
    </AdminTable>
  );
}
