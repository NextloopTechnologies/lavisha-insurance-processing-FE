  "use client";
  import CreateUser from "@/components/CreateUser";
  import SidebarLayout from "@/components/SidebarLayout";
  import { useEffect, useState } from "react";
  import Cookies from "js-cookie";
  import { saveSearch, savedSearch, useListUrl } from "@/lib/listUrl";
  import {
    deleteUsers,
    getUserById,
    getUsersByParams,
  } from "@/services/users";
  import { UserTable } from "@/components/UserTable";
  import LoadingOverlay from "@/components/LoadingOverlay";
  import DeletePopup from "@/components/DeletePopup";
  import CreateEditUser from "@/components/CreateEditUser";
  import { Button } from "@/components/ui/button";
  import { Plus } from "lucide-react";

  export default function UserTableContent() {
    const [loading, setLoading] = useState(false);
    const [users, setUsers] = useState([]);
    const [user, setUser] = useState(null);
    const [openDialoge, setOpenDialog] = useState(false);
    const { page, setPage } = useListUrl();
    const pageSize = 10;
    const [total, setTotal] = useState(1);
    const [openDeleteDialog, setOpenDeleteDialog] = useState(false);
    const [selectedId, setSelectedId] = useState<string | null>(null);
    // null until read from the browser's storage, after mount
    const [search, setSearch] = useState<string | null>(null);
    useEffect(() => setSearch(savedSearch("/user")), []);
    const handleSearch = (text: string) => {
      saveSearch("/user", text);
      setSearch(text);
      setPage(1);
    };

    const roles = Cookies.get("user_role")?.split(",") || []; // supports multiple roles

    const fetchUsers = async () => {
      setLoading(true);
      try {
        const query: any = {
          skip: (page - 1) * pageSize,
          take: pageSize,
          sortBy: "createdAt",
          sortOrder: "desc",
        };

        if (search) query.name = search;

        const res = await getUsersByParams(query);
        if (res?.status === 200) {
          setUsers(res.data.data);
          const pages = Math.max(1, Math.ceil(res.data.total / pageSize));
          setTotal(pages);
          if (page > pages) setPage(pages);
        }
      } catch (err) {
        console.error("Failed to fetch claims:", err);
      } finally {
        setLoading(false);
      }
    };

    useEffect(() => {
      if (search !== null) fetchUsers();
    }, [page, search]);

    const fetchUserById = async (id: string) => {
      setLoading(true);
      try {
        const res = await getUserById(id);
        if (res?.status === 200) {
          setUser(res.data);
        }
      } catch (err) {
        console.error("Failed to fetch claims:", err);
      } finally {
        setLoading(false);
      }
    };

    // useEffect(() => {
    //   if (selectedId) {
    //     fetchUserById(selectedId);
    //   }
    // }, [selectedId]);

    const handleDeleteClaim = (id: string) => {
      setSelectedId(id);
      setOpenDeleteDialog(true);
    };

    const confirmDelete = async () => {
      setOpenDeleteDialog(false);
      const res = await deleteUsers(selectedId);
      if (res?.status === 200) {
        fetchUsers();
      }
    };
    const handlegetUser = async (id?: string) => {
      setLoading(true);
      try {
        const res = await getUserById(id);
        if (res?.status === 200) {
          setUser(res.data);
          setOpenDialog(true);  
        }
      } catch (err) {
        console.error("Failed to fetch user:", err);
      } finally {
        setLoading(false);
      }
    };  
    const handleCloseDialog = () => {
      setOpenDialog(false);
      // setUser(null);
    };
    return (
      <SidebarLayout>
        {loading && <LoadingOverlay />}
        <div className="h-[calc(100vh-80px)] bg-gray-100  overflow-y-auto">
        
          <UserTable
            data={users}
            page={page}
            setPage={setPage}
            total={total}
            handleDeleteClaim={handleDeleteClaim}
            handlegetUser={handlegetUser}
            key={search === null ? "loading" : "ready"}
            search={search ?? ""}
            onSearch={handleSearch}
            roles={roles}
            setOpenDialog={setOpenDialog}
          />
          <CreateEditUser
            open={openDialoge}
            onOpenChange={(isOpen) => {
              setOpenDialog(isOpen);
              if (!isOpen) setUser(null); // ✅ already correct, keep this
            }}
            isEditMode={!!user}  // ✅ cleaner boolean
          >
            <CreateUser userData={user} setUserData={setUser} setOpenDialog={setOpenDialog} fetchUsers={fetchUsers} 
            
            />
          </CreateEditUser>
          <DeletePopup
            open={openDeleteDialog}
            onOpenChange={setOpenDeleteDialog}
            onConfirm={confirmDelete}
            title="Do you want to delete this user?"
            confirmText="Delete"
            cancelText="Cancel"
          />
        </div>
      </SidebarLayout>
    );
  }
