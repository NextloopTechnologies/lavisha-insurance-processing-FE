"use client";

import { DataTable } from "@/components/DataTable";
import SidebarLayout from "@/components/SidebarLayout";
import ClaimsUploadDialog from "@/components/ClaimsUploadDialog";
import { deleteClaims, getClaimsByParams, getClaimsForExport } from "@/services/claims";
import { useEffect, useRef, useState } from "react";
import { getUsersDropdown } from "@/services/users";
import LoadingOverlay from "@/components/LoadingOverlay";
import DeletePopup from "@/components/DeletePopup";
import { getComments } from "@/services/comments";
import { useRoles, isLarishaUser } from "@/lib/roles";
import { useListUrl, saveSearch, savedSearch } from "@/lib/listUrl";
import { dateFrom, listFrom } from "@/lib/listParams";
import { STATUS_NAMES } from "@/lib/claimStatus";
import { exportClaimsToExcel } from "@/lib/exportExcel";
import { apiMessage } from "@/lib/apiError";
import { format } from "date-fns";
import { toast } from "sonner";

const PATH = "/claims";
const PAGE_SIZE = 10;

export default function ClaimsContent() {
  const [mounted, setMounted] = useState(false);
  const [loggedInUserRole, setLoggedInUserRole] = useState<string | null>(null);
  const [claims, setClaims] = useState([]);
  const [loading, setLoading] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [openUpload, setOpenUpload] = useState(false);
  const [total, setTotal] = useState(1);
  const [openDeleteDialog, setOpenDeleteDialog] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [users, setUsers] = useState([]);
  const [commentsCountMap, setCommentsCountMap] = useState<{ [key: string]: number }>({});
  const [search, setSearch] = useState("");
  const { params, page, setPage, setParams } = useListUrl();
  const status = listFrom(params.get("status"), Object.keys(STATUS_NAMES)).join(",");
  const date = dateFrom(params.get("date"));
  const latestRequest = useRef(0);

  const roles = useRoles(); // read after mount, so the server and browser render the same table
  const isLarishaStaff = isLarishaUser(roles);

  // the browser's own storage is read after mount for the same reason
  useEffect(() => {
    setSearch(savedSearch(PATH));
    setLoggedInUserRole(localStorage.getItem("userRole"));
    setMounted(true);
  }, []);

  const fetchUsersDropdown = async () => {
    try {
      const res = await getUsersDropdown("ADMIN");
      if (res?.status === 200) {
        setUsers(res.data);
      }
    } catch (err) {
      console.error("Failed to fetch users:", err);
    }
  };

  // assignees are Larisha's staff; a hospital user may not list them (the API answers 403)
  useEffect(() => {
    if (isLarishaStaff) fetchUsersDropdown();
  }, [isLarishaStaff]);

  /** The filters on screen, as the API takes them. */
  const filters = (): Record<string, string> => ({
    ...(search && { patientName: search, hospitalName: search, refNumber: search }),
    ...(status && { status }),
    ...(date && { createdFrom: date }),
  });

  const fetchClaims = async () => {
    const request = ++latestRequest.current;
    setLoading(true);
    try {
      const res = await getClaimsByParams({
        skip: (page - 1) * PAGE_SIZE,
        take: PAGE_SIZE,
        sortBy: "createdAt",
        sortOrder: "desc",
        ...filters(),
      });
      // a slower, older request must not replace what a newer one brought
      if (res?.status === 200 && request === latestRequest.current) {
        const pages = Math.max(1, Math.ceil(res.data.total / PAGE_SIZE));
        setClaims(res.data.data);
        setTotal(pages);
        if (page > pages) setPage(pages);
      }
    } catch (err) {
      console.error("Failed to fetch claims:", err);
    } finally {
      if (request === latestRequest.current) setLoading(false);
    }
  };

  useEffect(() => {
    if (mounted) fetchClaims();
  }, [mounted, page, status, date, search]);

  const handleSearch = (text: string) => {
    saveSearch(PATH, text);
    setSearch(text);
    setPage(1);
  };

  const handleDownload = async () => {
    setDownloading(true);
    try {
      const { data } = await getClaimsForExport(filters());
      if (data.length) exportClaimsToExcel(data, isLarishaStaff);
      else toast.info("There are no claims to download.");
    } catch (error) {
      toast.error(apiMessage(error, "Could not download the claims. Please try again."));
    } finally {
      setDownloading(false);
    }
  };

  // ✅ FIX: batch comment fetching
  useEffect(() => {
    if (!loggedInUserRole || claims.length === 0) return;

    const fetchAllComments = async () => {
      try {
        const results = await Promise.all(
          claims.map((claim) =>
            getComments({
              insuranceRequestId: claim.id,
            })
          )
        );

        const newMap = {};

        results.forEach((res, index) => {
          if (res?.status === 200) {
            const unread = res.data.filter((item) => {
              if (loggedInUserRole === "HOSPITAL") {
                return !item.isRead && item?.creator?.role !== "HOSPITAL";
              }
              return !item.isRead && item?.creator?.role === "HOSPITAL";
            });

            newMap[claims[index].id] = unread.length;
          }
        });

        setCommentsCountMap(newMap);
      } catch (err) {
        console.error("Comments fetch error:", err);
      }
    };

    fetchAllComments();
  }, [claims, loggedInUserRole]);

  const handleDeleteClaim = (id: string) => {
    setSelectedId(id);
    setOpenDeleteDialog(true);
  };

  const confirmDelete = async () => {
    setOpenDeleteDialog(false);
    const res = await deleteClaims(selectedId);
    if (res?.status === 200) fetchClaims();
  };

  // ✅ CRITICAL: prevent hydration mismatch — keep the sidebar on screen meanwhile so the page doesn't blank out
  if (!mounted) return <SidebarLayout><div className="bg-gray-100" /></SidebarLayout>;

  return (
    <SidebarLayout>
      {loading && <LoadingOverlay />}
      <div className="bg-gray-100">
        <DataTable
          data={claims}
          page={page}
          setPage={setPage}
          total={total}
          handleDeleteClaim={handleDeleteClaim}
          search={search}
          onSearch={handleSearch}
          statuses={status ? status.split(",") : []}
          onStatusesChange={(next) => setParams({ status: next.join(",") })}
          date={date ? new Date(`${date}T00:00:00`) : undefined}
          onDateChange={(next) => setParams({ date: next ? format(next, "yyyy-MM-dd") : null })}
          onDownload={handleDownload}
          downloading={downloading}
          onUpload={isLarishaStaff ? () => setOpenUpload(true) : undefined}
          roles={roles}
          setClaims={setClaims}
          users={users}
          commentsCountMap={commentsCountMap}
        />

        {openUpload && (
          <ClaimsUploadDialog
            onClose={() => setOpenUpload(false)}
            onAdded={() => {
              setOpenUpload(false);
              if (page === 1) fetchClaims();
              else setPage(1);
            }}
          />
        )}

        <DeletePopup
          open={openDeleteDialog}
          onOpenChange={setOpenDeleteDialog}
          onConfirm={confirmDelete}
          title="Do you want to delete this Claim?"
          confirmText="Delete"
          cancelText="Cancel"
        />
      </div>
    </SidebarLayout>
  );
}
