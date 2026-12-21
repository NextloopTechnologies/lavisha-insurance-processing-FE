"use client";
import { Button } from "./ui/button";
import { DatePicker } from "@/components/DatePicker";
import { useRouter } from "next/navigation";
import { Plus, Eye, Pencil, Trash2, Download, Upload } from "lucide-react";
import { useEffect, useState } from "react";
import { MultiSelect } from "./MultiSelect";
import Link from "next/link";
import { StatusType } from "@/types/claims";
import { format } from "date-fns";
import { STATUS_LABELS, claimStatusFilterOptions } from "@/lib/utils";
import { isLarishaUser } from "@/lib/roles";
import AssigneeDropdown from "./AssigneeDropdown";
import HighlightNote from "./HighlightNote";
import ListSearch from "./ListSearch";
import Pagination from "./Pagination";
import type { SearchOption } from "./SearchSelect";
import { UserRole } from "@/types/comments";
import { markCommentsAsRead } from "@/services/comments";
import { singleActionRow } from "@/lib/rowAction";

type DATA = {
  id?: number;
  patientName?: string;
  status?: string;
  doctorName?: string;
  createdAt: string;
  updatedAt:string;
  description?: string;
  claimId: string;
  refNumber?: string;
  externalClaimNo?: string;
  isPreAuth: string;
  tpaName?: string;
  insuranceCompany?: string;
  assignee?: SearchOption | null;
  /** other claims with the same external claim number */
  sameExternalClaimNo?: string[];
  patient: {
    id?: string;
    name?: string;
    hospital?: {
      id: string;
      name: string;
    };
  };
  commentsCountMap: { [key: string]: number };
  dateOfAdmission?: string;
  dateOfDischarge?: string;
  diagnosis?: string;
  provisioalAmount?:string;
};
export const eyeTap = async (roles: string[], refNumber: Number) => {
  try {
    const response = await markCommentsAsRead(refNumber);
    return response.data;
  } catch (error) {
    console.error("Failed to mark comments as read:", error);
  }
 
};

export function DataTable({
  data,
  page,
  setPage,
  total,
  handleDeleteClaim,
  search,
  onSearch,
  statuses,
  onStatusesChange,
  date,
  onDateChange,
  onDownload,
  downloading = false,
  onUpload,
  roles,
  setClaims,
  users,
  commentsCountMap,
}: {
  roles?: string[];
  data: DATA[];
  page: number;
  setPage: (page: number) => void;
  /** number of pages */
  total: number;
  handleDeleteClaim: any;
  search: string;
  onSearch: (text: string) => void;
  statuses: string[];
  onStatusesChange: (statuses: string[]) => void;
  date?: Date;
  onDateChange: (date?: Date) => void;
  onDownload: () => void;
  downloading?: boolean;
  /** Larisha only */
  onUpload?: () => void;
  setClaims?: any;
  users?: SearchOption[];
  commentsCountMap: { [key: string]: number };
}) {
  const router = useRouter();
  const isLarisha = isLarishaUser(roles ?? []);
  // hospitals and admins work a claim from Edit (form + chat + workflow); managers and super-admins use View
  const canEditClaims = roles?.includes(UserRole.HOSPITAL) || roles?.includes(UserRole.ADMIN);

  // opening a claim shows its chat, so its comments are marked read first (not for drafts)
  const openClaimForEdit = async (row: any) => {
    if (row?.status !== StatusType.DRAFT) await eyeTap(roles, row?.id);
    router.push(`/newClaim/${row?.refNumber}`);
  };
  const openClaimForView = async (row: any) => {
    await eyeTap(roles, row?.id);
    window.location.assign(`/claims/${row?.refNumber}`);
  };
  const canViewClaim = (row: any) =>
    row?.status !== StatusType.DRAFT &&
    !canEditClaims &&
    row.assignee !== null;
  // a row opens its claim when that is its only action; a lone delete (draft) never runs from a row click
  const rowOpenAction = (row: any) => {
    const actionCount = [canEditClaims, row?.status === StatusType.DRAFT, canViewClaim(row)].filter(Boolean).length;
    if (actionCount !== 1) return null;
    if (canEditClaims) return () => openClaimForEdit(row);
    if (canViewClaim(row)) return () => openClaimForView(row);
    return null;
  };

  const [currentTime, setCurrentTime] = useState(Date.now());
  const TAT_MINUTES = 10;

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(Date.now());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const getTATStatus = (status: string, updatedAt: string) => {
  if (status === StatusType.CASHLESS_NOT_UTILIZED) {
    return { text: "Closed", color: "bg-gray-200 text-gray-700" };
  }
  if ([StatusType.SETTLED, StatusType.INVOICE_RAISED, StatusType.INVOICE_SETTLED].includes(status as StatusType)) {
    return { text: "Settled", color: "bg-green-100 text-green-800 border border-green-200" };
  }
  if (!updatedAt) return { text: "-", color: "bg-gray-100 text-gray-800" };

  const updatedTime = new Date(updatedAt).getTime();
  const expiryTime = updatedTime + TAT_MINUTES * 60 * 1000;
  const diff = expiryTime - currentTime;

 if (diff <= 0) {
  const delayMs = Math.abs(diff);
  const totalSeconds = Math.floor(delayMs / 1000);
  const totalMinutes = Math.floor(totalSeconds / 60);
  const totalHours = Math.floor(totalMinutes / 60);
  const totalDays = Math.floor(totalHours / 24);
  const totalMonths = Math.floor(totalDays / 30);
  const totalYears = Math.floor(totalMonths / 12);

  const seconds = totalSeconds % 60;
  const minutes = totalMinutes % 60;
  const hours = totalHours % 24;
  const days = totalDays % 30;
  const months = totalMonths % 12;

  let delayText = "";
  if (totalYears > 0) {
    delayText = `+${totalYears}y ${months}mo`;
  } else if (totalMonths > 0) {
    delayText = `+${totalMonths}mo ${days}d`;
  } else if (totalDays > 0) {
    delayText = `+${totalDays}d ${hours.toString().padStart(2, "0")}h`;
  } else if (totalHours > 0) {
    delayText = `+${totalHours}h ${minutes.toString().padStart(2, "0")}m`;
  } else {
    delayText = `+${minutes.toString().padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`;
  }

  return {
    text: delayText,
    color: "bg-red-100 text-red-800 border border-red-300 animate-pulse",
  };
}

  // Active countdown — yellow
  const minutes = Math.floor(diff / 1000 / 60);
  const seconds = Math.floor((diff / 1000) % 60);
  const formatted = `${minutes.toString().padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`;

  return {
    text: formatted,
    color: "bg-yellow-100 text-yellow-800 border border-yellow-200",
  };
};

  const toggleStatus = (status: string) =>
    onStatusesChange(statuses.includes(status) ? statuses.filter((item) => item !== status) : [...statuses, status]);

  const thStyle = {
    position: "sticky" as const,
    top: 0,
    backgroundColor: "#3E79D6",
    color: "white",
    zIndex: 10,
  };

  return (
    <div className="min-h-[calc(100vh-75px)] p-4">
      {/* Top bar */}
      <div className="flex flex-wrap gap-4 justify-between items-center mb-4">
        <div className="flex flex-wrap items-center gap-2">
          <ListSearch value={search} onSearch={onSearch} />
          <MultiSelect
            mode="multi"
            selectedStatuses={statuses}
            status={claimStatusFilterOptions()}
            toggleStatus={toggleStatus}
            setSelectedStatuses={onStatusesChange}
          />
          <div className="flex items-center">
            <DatePicker date={date} onChange={onDateChange} disableFuture />
            {date && (
              <button type="button" aria-label="Clear date" className="ml-2 cursor-pointer text-2xl" onClick={() => onDateChange(undefined)}>
                X
              </button>
            )}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {onUpload && (
            <Button
              variant="outline"
              onClick={onUpload}
              className="rounded-sm border-[#3E79D6] text-[#3E79D6] hover:text-[#3E79D6] cursor-pointer"
            >
              <Upload className="h-4 w-4" /> Upload Excel
            </Button>
          )}
          <Button
            onClick={onDownload}
            disabled={downloading}
            className="bg-green-700 hover:bg-green-800 text-white rounded-sm cursor-pointer"
          >
            <Download className="h-4 w-4" /> Download Excel
          </Button>
          <Button
            onClick={() => router.push("/newClaim")}
            className="bg-[#3E79D6] hover:bg-[#3E79D6] text-white rounded-sm cursor-pointer"
          >
            <Plus className="h-4 w-4" /> New Claim
          </Button>
        </div>
      </div>

      {/* Table */}
      <div
        className="rounded-sm bg-white border"
        style={{
          height: "calc(100vh - 210px)",
          overflowY: "auto",
          overflowX: "scroll",
        }}
      >
        <table className="min-w-full border-collapse">
          <thead>
            <tr>
              <th style={thStyle} className="border py-2 px-3 text-left text-sm font-normal whitespace-nowrap">
                Patient Name
              </th>
              {isLarisha && (
                <th style={thStyle} className="border py-2 px-3 text-left text-sm font-normal whitespace-nowrap">
                  Hospital Name
                </th>
              )}
              <th style={thStyle} className="border py-2 px-3 text-left text-sm font-normal whitespace-nowrap">Claim ID</th>
              <th style={thStyle} className="border py-2 px-3 text-left text-sm font-normal whitespace-nowrap">Claim No (External)</th>
              {/* <th style={thStyle} className="border py-2 px-3 text-left text-sm font-normal whitespace-nowrap">Description</th> */}
              <th style={thStyle} className="border py-2 px-3 text-left text-sm font-normal whitespace-nowrap">Status</th>
              <th style={thStyle} className="border py-2 px-3 text-left text-sm font-normal whitespace-nowrap">TAT Clock</th>
              <th style={thStyle} className="border py-2 px-3 text-left text-sm font-normal whitespace-nowrap">Updated Date</th>
              <th style={thStyle} className="border py-2 px-3 text-left text-sm font-normal whitespace-nowrap">Admission Date</th>
              {/* <th style={thStyle} className="border py-2 px-3 text-left text-sm font-normal whitespace-nowrap">Discharge Date</th> */}
              {/* <th style={thStyle} className="border py-2 px-3 text-left text-sm font-normal whitespace-nowrap">Created Date</th> */}
              <th style={thStyle} className="border py-2 px-3 text-left text-sm font-normal whitespace-nowrap">Diagnosis</th>
              {/* <th style={thStyle} className="border py-2 px-3 text-left text-sm font-normal whitespace-nowrap">Provisional Amount</th> */}
              {/* <th style={thStyle} className="border py-2 px-3 text-left text-sm font-normal whitespace-nowrap">Dr. Name</th> */}
              {/* <th style={thStyle} className="border py-2 px-3 text-left text-sm font-normal whitespace-nowrap">Pre-Auth Status</th> */}
              {isLarisha && (
                <th style={thStyle} className="border py-2 px-3 text-left text-sm font-normal whitespace-nowrap">Staff Name</th>
              )}
              <th style={thStyle} className="border py-2 px-3 text-center text-sm font-normal whitespace-nowrap">Action</th>
           
            </tr>
          </thead>
          <tbody className="bg-white">
            {data?.length
              ? data.map((row, index) => (
                  <tr key={index} {...singleActionRow(rowOpenAction(row), row.sameExternalClaimNo?.length ? "bg-amber-50 hover:bg-amber-100" : "hover:bg-gray-50")}>
                    <td className="border py-2 px-3 text-sm">{row?.patient.name}</td>
                    {isLarisha && (
                      <td className="border py-2 px-3 text-sm">{row?.patient?.hospital?.name || "---"}</td>
                    )}
                    <td className="border py-2 px-3 text-sm min-w-[120px]">{row?.refNumber}</td>
                    <td className="border py-2 px-3 text-sm min-w-[120px]">
                      {row?.externalClaimNo}
                      <HighlightNote matches={row.sameExternalClaimNo} />
                    </td>
                    {/* <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <td className="border py-2 px-3 text-sm min-w-[200px] cursor-pointer">
                            <span className="truncate block max-w-[200px]">
                              {row?.description?.length > 30
                                ? row?.description.slice(0, 30) + "..."
                                : row?.description}
                            </span>
                          </td>
                        </TooltipTrigger>
                        <TooltipContent className="max-w-xs break-words">
                          {row?.description}
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider> */}
                    <td className="border py-2 px-3 text-sm whitespace-nowrap">{STATUS_LABELS[row.status]}</td>
                    <td className="border py-2 px-3 text-sm whitespace-nowrap">
                      {(() => {
                        const tat = getTATStatus(row.status, row.updatedAt);
                        return (
                          <span className={`px-2 py-0.5 rounded-full text-xs font-semibold inline-block min-w-16 whitespace-nowrap text-center ${tat.color}`}>
                            {tat.text}
                          </span>
                        );
                      })()}
                    </td>
                    <td className="border py-2 px-3 text-sm whitespace-nowrap">{format(new Date(row.updatedAt), "yyyy/MM/dd")}</td>
                    <td className="border py-2 px-3 text-sm whitespace-nowrap">{row?.dateOfAdmission ? format(new Date(row.dateOfAdmission), "yyyy/MM/dd") : "---"}</td>
                    {/* <td className="border py-2 px-3 text-sm whitespace-nowrap">{row?.dateOfDischarge ? format(new Date(row.dateOfDischarge), "yyyy/MM/dd") : "---"}</td> */}
                    {/* <td className="border py-2 px-3 text-sm whitespace-nowrap">{format(new Date(row.createdAt), "yyyy/MM/dd")}</td> */}
                    <td className="border py-2 px-3 text-sm whitespace-nowrap">{row?.diagnosis || "---"}</td>
                    {/* <td className="border py-2 px-3 text-sm whitespace-nowrap">{row?.provisionalAmount || "---"}</td> */}
                    {/* <td className="border py-2 px-3 text-sm">{row?.doctorName}</td> */}
                    {/* <td className="border py-2 px-3 text-sm">{row?.isPreAuth ? "True" : "False"}</td> */}
                    {isLarisha && (
                      <td className="border py-2 px-3 text-sm">
                        <AssigneeDropdown
                          claimId={row?.refNumber}
                          assignee={row?.assignee}
                          users={users}
                          onUpdate={(refNumber, assignee) =>
                            setClaims((prev) =>
                              prev.map((c) =>
                                c.refNumber === refNumber ? { ...c, assignee, updatedAt: new Date().toISOString() } : c
                              )
                            )
                          }
                        />
                      </td>
                    )}
                    <td className="border py-2 px-3 text-sm">
                      <div className="flex gap-2 text-muted-foreground items-center justify-center">
                        {canEditClaims && (
                          <Link
                            href={`/newClaim/${row?.refNumber}`}
                            className="relative inline-flex p-2"
                            aria-label={`Edit claim ${row?.refNumber}`}
                            onClick={(event) => {
                              event.preventDefault();
                              openClaimForEdit(row);
                            }}
                          >
                            <Pencil className="w-4 h-4 hover:text-green-600 cursor-pointer" />
                            {row?.status !== StatusType.DRAFT && commentsCountMap[row?.id] > 0 && (
                              <span className="absolute top-0 right-0 bg-red-500 text-white text-[10px] w-4 h-4 flex items-center justify-center rounded-full">
                                {commentsCountMap[row?.id]}
                              </span>
                            )}
                          </Link>
                        )}
                        {row?.status == StatusType.DRAFT && (
                          <Trash2
                            onClick={() => handleDeleteClaim(row.refNumber)}
                            className="w-4 h-4 hover:text-red-600 cursor-pointer"
                          />
                        )}
                        {canViewClaim(row) && (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="relative"
                            onClick={() => openClaimForView(row)}
                          >
                            <Eye size={20} className="text-[#3E79D6]" />
                            {commentsCountMap[row?.id] > 0 && (
                              <span className="absolute top-0 right-0 bg-red-500 text-white text-[10px] w-4 h-4 flex items-center justify-center rounded-full">
                                {commentsCountMap[row?.id]}
                              </span>
                            )}
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              : null}
          </tbody>
        </table>
        {data?.length == 0 && (
          <div className="text-center w-full flex justify-center items-center" style={{ height: "calc(100% - 50px)" }}>
            No record found
          </div>
        )}
      </div>

      <Pagination page={page} totalPages={total} setPage={setPage} />
    </div>
  );
}
