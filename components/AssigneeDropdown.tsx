import { updateClaimsAssignee } from "@/services/claims";
import { apiMessage } from "@/lib/apiError";
import { toast } from "sonner";
import SearchSelect, { SearchOption } from "./SearchSelect";

/** Picks the staff member who works on a claim. */
const AssigneeDropdown = ({
  claimId,
  assignee,
  onUpdate,
  users,
}: {
  claimId: string;
  assignee?: SearchOption | null;
  onUpdate: (claimId: string, assignee: SearchOption | null) => void;
  users: SearchOption[];
}) => {
  const handleChange = async (id: string) => {
    onUpdate(claimId, users.find((u) => u.id === id) ?? null);
    try {
      const res = await updateClaimsAssignee(claimId, { assignedTo: id });
      if (res.status === 200) toast.success("Staff member updated.");
    } catch (error) {
      toast.error(apiMessage(error, "Could not update the staff member."));
      onUpdate(claimId, assignee ?? null);
    }
  };

  return (
    <SearchSelect
      bare
      label="Staff Name"
      emptyText="Select staff"
      className="w-[160px]"
      value={assignee?.id}
      selectedName={assignee?.name}
      options={users}
      onChange={handleChange}
    />
  );
};

export default AssigneeDropdown;
