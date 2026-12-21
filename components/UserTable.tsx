"use client";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "./ui/button";
import ListSearch from "./ListSearch";
import Pagination from "./Pagination";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "./ui/tooltip";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { UserRole } from "@/types/comments";

const Role = {
  ADMIN: "Admin",
  SUPER_ADMIN: "Super Admin",
  HOSPITAL: "Hospital",
  HOSPITAL_MANAGER: "Hospital Manager",
};

type DATA = {
  id?: string;
  name?: string;
  email?: string;
  address?: string;
  hospital?: {
    id?: string;
    name?: string;
  };
  role: string;
};

export function UserTable({
  data,
  page,
  setPage,
  total,
  handleDeleteClaim,
  search,
  onSearch,
  roles,
  handlegetUser,
  setOpenDialog,
}: {
  roles?: string[];
  data: DATA[];
  page: number;
  setPage: (page: number) => void;
  /** number of pages */
  total: number;
  handleDeleteClaim?: any;
  search: string;
  onSearch: (text: string) => void;
  handlegetUser?: (id?: string) => void;
  setOpenDialog?: any;
}) {
  return (
    <div className="min-h-[calc(100vh-265px)] p-4">
      {/* Top bar */}

      <div className=" flex flex-wrap gap-4 justify-between items-center mb-4">
        <div className="flex md:min-w-full gap-2 justify-between items-center ">
          <ListSearch value={search} onSearch={onSearch} />
          <div className="">
            <Button
              onClick={() => setOpenDialog(true)}
              className="bg-[#3E79D6] hover:bg-[#3E79D6] text-white rounded-sm hidden md:flex cursor-pointer"
            >
              <Plus className="mr-2 h-4 w-4" /> Create User
            </Button>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <div className="overflow-y-auto rounded-sm bg-white border h-[calc(100vh-100px)] md:h-[calc(100vh-210px)]">
          <Table className="min-w-full ">
            <TableHeader className="text-red-400  w-full">
              <TableRow className="bg-white text-[#FBBC05]">
                {/* <div className="rounded-md border  w-20"> */}
                {/* <TableHead className="text-[#FBBC05] border p-3">S No.</TableHead> */}
                <TableHead className="text-[#FFFF] bg-[#3E79D6] border p-3">
                  Name
                </TableHead>
                <TableHead className="text-[#FFFF] bg-[#3E79D6] border p-3">
                  Email
                </TableHead>
                {roles.includes(UserRole.HOSPITAL) && (
                  <TableHead className="text-[#FFFF] bg-[#3E79D6] border p-3 ">
                    Address
                  </TableHead>
                )}
                {roles.includes(UserRole.HOSPITAL_MANAGER) && (
                  <TableHead className="text-[#FFFF] bg-[#3E79D6] border p-3 ">
                    Hospital Name
                  </TableHead>
                )}
                <TableHead className="text-[#FFFF] bg-[#3E79D6] border p-3 ">
                  Role
                </TableHead>
                <TableHead className="text-center text-[#FFFF] bg-[#3E79D6] border p-3">
                  Action
                </TableHead>
                {/* </div> */}
              </TableRow>
            </TableHeader>
            <TableBody className="bg-white">
              {data?.length
                ? data?.map((row, index) => (
                  <TableRow key={index + "_" + row?.name} className="">
                    {/* <TableCell className=" border p-3">{row.id}</TableCell> */}

                    <TableCell className=" border p-5">{row?.name}</TableCell>
                    <TableCell className=" border p-5 md:w-32 min-w-[120px]">
                      {row?.email}
                    </TableCell>
                    {roles.includes(UserRole.HOSPITAL) && (
                      <TooltipProvider>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <TableCell className="border p-5 md:w-48 min-w-[200px] cursor-pointer">
                              <span className="truncate block max-w-[190px] ">
                                {row?.address?.length > 30
                                  ? row?.address.slice(0, 30) + "..."
                                  : row?.address}
                              </span>
                            </TableCell>
                          </TooltipTrigger>
                          <TooltipContent className="max-w-xs break-words">
                            {row?.address}
                          </TooltipContent>
                        </Tooltip>
                      </TooltipProvider>
                    )}

                    {roles.includes(UserRole.HOSPITAL_MANAGER) && (
                      <TableCell className=" border p-5 md:w-48 min-w-[250px] ">
                        {row?.hospital?.name}
                      </TableCell>
                    )}

                    <TableCell className=" border p-5 md:w-48 min-w-[250px] ">
                      {Role[row?.role]}
                    </TableCell>

                    <TableCell className=" border p-5">
                      <div className="flex gap-2 justify-start text-muted-foreground">
                        {/* <Eye
                            className="w-4 h-4 hover:text-blue-600 cursor-pointer"
                          /> */}
                        {/* <Link href={`/user/${row?.id}`}> */}
                        <Pencil
                          onClick={() => handlegetUser(row?.id)}
                          className="w-4 h-4 hover:text-green-600 cursor-pointer"
                        />
                        {/* </Link> */}
                        {Role[row?.role] !== "Super Admin" && (
                          <Trash2
                            onClick={() => handleDeleteClaim(row.id)}
                            className="w-4 h-4 hover:text-red-600 cursor-pointer"
                          />
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))
                : null}
            </TableBody>
          </Table>
          {data?.length == 0 ? (
            <div className="text-center w-full flex justify-center items-center h-[calc(100%-300px)] md:h-[calc(100%-210px)]">
              No record found
            </div>
          ) : (
            ""
          )}
        </div>
        <Pagination page={page} totalPages={total} setPage={setPage} />
      </div>
    </div>
  );
}
