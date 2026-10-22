"use client";

import * as React from "react";
import { Search, UserCheck, UserX } from "lucide-react";
import { toast } from "sonner";
import type { AccountStatus, Role } from "@/lib/api/types";
import { formatDate } from "@/lib/format";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { useAuth, useSetUserActive, useUsers } from "@/hooks/use-api";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { PageHeader } from "@/components/shared/page-header";
import { PaginationControls } from "@/components/shared/pagination-controls";

const ROLE_LABEL: Record<Role, string> = { STUDENT: "Student", LANDLORD: "Landlord", ADMIN: "Admin" };

export function UsersAdmin() {
  const { user: me } = useAuth();
  const [q, setQ] = React.useState("");
  const [role, setRole] = React.useState<Role | "ALL">("ALL");
  const [status, setStatus] = React.useState<AccountStatus | "ALL">("ALL");
  const [page, setPage] = React.useState(0);
  const dq = useDebouncedValue(q, 300);
  const users = useUsers({ q: dq || undefined, role: role === "ALL" ? undefined : role, status: status === "ALL" ? undefined : status, page, size: 20 });
  const setActive = useSetUserActive();

  return (
    <div className="space-y-6">
      <PageHeader title="Users" description="Deactivating a landlord hides their listings. A student's reviews stay up as “Former student”." />
      <div className="flex flex-wrap gap-3">
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <Input
            aria-label="Search by name or email"
            placeholder="Search by name or email"
            className="pl-9"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(0);
            }}
          />
        </div>
        <Select value={role} onValueChange={(v) => (setRole(v as Role | "ALL"), setPage(0))}>
          <SelectTrigger className="w-40" aria-label="Role">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All roles</SelectItem>
            <SelectItem value="STUDENT">Students</SelectItem>
            <SelectItem value="LANDLORD">Landlords</SelectItem>
            <SelectItem value="ADMIN">Admins</SelectItem>
          </SelectContent>
        </Select>
        <Select value={status} onValueChange={(v) => (setStatus(v as AccountStatus | "ALL"), setPage(0))}>
          <SelectTrigger className="w-40" aria-label="Status">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">Any status</SelectItem>
            <SelectItem value="ACTIVE">Active</SelectItem>
            <SelectItem value="DEACTIVATED">Deactivated</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {users.error ? (
        <ErrorState error={users.error} onRetry={() => users.refetch()} />
      ) : users.isPending ? (
        <Skeleton className="h-80" />
      ) : users.data.items.length === 0 ? (
        <EmptyState illustration="inbox" title="No one matches" description="Try another name, or clear the filters." />
      ) : (
        <div className="rounded-lg border bg-card shadow-sm">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Joined</TableHead>
                <TableHead>
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.data.items.map((u) => {
                const active = u.status === "ACTIVE";
                return (
                  <TableRow key={u.id}>
                    <TableCell>
                      <span className="block font-medium">{u.displayName}</span>
                      <span className="text-sm text-muted-foreground">{u.email}</span>
                    </TableCell>
                    <TableCell>{ROLE_LABEL[u.role]}</TableCell>
                    <TableCell>
                      {active ? (
                        <Badge variant="success">
                          <UserCheck aria-hidden /> Active
                        </Badge>
                      ) : (
                        <Badge variant="muted">
                          <UserX aria-hidden /> Deactivated
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-muted-foreground">{formatDate(u.createdAt)}</TableCell>
                    <TableCell className="text-right">
                      {u.id === me?.id ? null : active ? (
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button variant="ghost" size="sm" className="text-destructive">
                              Deactivate
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Deactivate {u.displayName}?</AlertDialogTitle>
                              <AlertDialogDescription>
                                They won&apos;t be able to sign in.{u.role === "LANDLORD" ? " Their live listings will be hidden." : ""} You can reactivate them later.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancel</AlertDialogCancel>
                              <AlertDialogAction
                                variant="destructive"
                                onClick={() => setActive.mutate({ userId: u.id, active: false }, { onSuccess: () => toast.success(`${u.displayName} deactivated`) })}
                              >
                                Deactivate
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      ) : (
                        <Button variant="ghost" size="sm" onClick={() => setActive.mutate({ userId: u.id, active: true }, { onSuccess: () => toast.success(`${u.displayName} reactivated`) })}>
                          Reactivate
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}
      {users.data ? <PaginationControls page={page} totalPages={users.data.totalPages} totalItems={users.data.totalItems} label="people" onPageChange={setPage} /> : null}
    </div>
  );
}
