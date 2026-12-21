"use client";

import FileDrag from "@/components/FileDrag";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { isLarishaUser, useRoles } from "@/lib/roles";
import { toast } from "sonner";
import { INSURANCE_COMPANIES, TPA_OPTIONS } from "@/constants/menu";
import { uploadManyFiles, bulkDeleteFiles } from "@/services/files";
import { appendUploads, asArray, removeFromSlot, setRemark } from "@/lib/claimDocuments";
import { amountProblem } from "@/lib/claimMoney";
import { lastListUrl } from "@/lib/listUrl";
import { useRouter } from "next/navigation";
import { Building2, IndianRupee, Plus, UserIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { getUsersDropdown } from "@/services/users";
import CreateEditUser from "@/components/CreateEditUser";
import CreateUser from "@/components/CreateUser";
import SelectComponent from "./SelectComponent";
import SearchSelect from "./SearchSelect";
import { TextAreaField, TextField } from "./Field";
import { DatePicker2 } from "./DatePicker2";

export default function CreateClaim({
  handleCreateClaim,
  loading,
  setLoading,
  claimInputs,
  setClaimInputs,
  isEditMode = false,
  hospitalName = "", // the claim's own hospital
  embedded = false, // inside the claim workspace tab: no full-height scroll area, buttons in the flow
}) {
  const [hospitals, setHospitals] = useState([]);
  const [openHospitalDialog, setOpenHospitalDialog] = useState(false);
  // Remark (the API's `description`) is optional and hidden by default;
  // shown when toggled or already filled.
  const [showDescription, setShowDescription] = useState(false);
  const router = useRouter();

  // read after mount, so the server and the browser render the same form (no hydration error)
  const isLarisha = isLarishaUser(useRoles());

  const handleSelectChange = (value: string | boolean, name: string) => {
    setClaimInputs((prev) => ({ ...prev, [name]: value }));
  };

  const fetchHospitals = async () => {
    try {
      const res = await getUsersDropdown("HOSPITAL");
      if (res?.status === 200) setHospitals(res?.data);
    } catch (err) {
      console.error("Failed to fetch hospitals:", err);
    }
  };
  // only Larisha's staff pick a hospital; a hospital user may not list them (the API answers 403)
  useEffect(() => {
    if (isLarisha) fetchHospitals();
  }, [isLarisha]);

  const save = (status?: string) => {
    if (isLarisha && !claimInputs.hospitalId) return toast.error("Select the hospital.");
    if (!claimInputs.patientName?.trim()) return toast.error("Enter the patient name.");
    if (amountProblem(claimInputs.provisionalAmount) && !isEditMode) return toast.error("Correct the provisional amount.");
    handleCreateClaim(status);
  };

  const handleFileChange = async (value, name, multiple) => {
    if (name == "remove") {
      try {
        setLoading(true);
        await bulkDeleteFiles([value.fileName]);
        setClaimInputs((prev) => removeFromSlot(prev, value));
        toast.success("File removed successfully");
      } catch (error) {
        console.error("Bulk delete failed:", error);
        toast.error("Failed to remove file");
      } finally {
        setLoading(false);
      }
      return;
    }

    const files: File[] = Array.from(value);
    if (!files.length) return;
    try {
      setLoading(true);
      const uploaded = await uploadManyFiles(files, "claims");
      setClaimInputs((prev) => appendUploads(prev, name, uploaded, files));
      toast.success(files.length > 1 ? "Files uploaded successfully" : "File uploaded successfully");
    } catch (error) {
      console.error("Upload failed:", error);
      toast.error(files.length > 1 ? "Failed to upload files" : "Failed to upload file");
    } finally {
      setLoading(false);
    }
  };

  // embedded: the page stays open after saving, so leave room below the buttons for the success toasts (bottom-right)
  return (
    <div className={embedded ? "relative bg-gray-100 pb-32" : "h-[calc(100vh-80px)] bg-gray-100 overflow-y-scroll pb-24"}>
      <div className="flex justify-start gap-x-10 items-center mt-2 pl-16">
        <h2 className="text-lg font-semibold">
          {isEditMode ? "Edit Claim" : "Add New Claim"}
        </h2>
        <div className="flex items-center space-x-2 bg-white p-2 rounded-sm shadow-sm">
          <Checkbox
            id="isPreAuth"
            className=""
            onCheckedChange={(e) => handleSelectChange(e, "isPreAuth")}
            checked={claimInputs.isPreAuth}
          />
          <Label htmlFor="isPreAuth" className="text-sm">
            Is Pre-Auth Done?
          </Label>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-md p-4 w-full max-w-6xl mx-auto mt-4">

        <div className="grid grid-cols-1 gap-x-4 gap-y-5 pt-2 md:grid-cols-2 lg:grid-cols-3">
          {isLarisha && (
            <SearchSelect
              label="Hospital"
              required
              Icon={Building2}
              value={claimInputs.hospitalId}
              onChange={(value) => handleSelectChange(value, "hospitalId")}
              options={hospitals}
              selectedName={hospitalName || undefined}
              action={{ label: "Add New Hospital", onClick: () => setOpenHospitalDialog(true) }}
            />
          )}
          <TextField
            label="Patient Name"
            required
            Icon={UserIcon}
            autoComplete="off"
            maxLength={150}
            value={claimInputs.patientName}
            onChange={(e) => handleSelectChange(e.target.value, "patientName")}
          />
          <TextField
            label="Dr. Name"
            Icon={UserIcon}
            value={claimInputs.doctorName}
            onChange={(e) => handleSelectChange(e.target.value, "doctorName")}
          />
          <SelectComponent
            label="TPA Name"
            value={claimInputs.tpaName}
            onValueChange={(value) => handleSelectChange(value, "tpaName")}
            selectOption={TPA_OPTIONS}
            Icon={UserIcon}
          />
          <SelectComponent
            label="Insurance Company"
            value={claimInputs.insuranceCompany}
            onValueChange={(value) => handleSelectChange(value, "insuranceCompany")}
            selectOption={INSURANCE_COMPANIES}
            Icon={UserIcon}
          />
          <DatePicker2
            label="Admission Date"
            date={claimInputs.dateOfAdmission ? new Date(claimInputs.dateOfAdmission) : undefined}
            onChange={(date) => handleSelectChange(date ? date.toISOString() : "", "dateOfAdmission")}
          />
          <TextField
            label="Diagnosis"
            Icon={UserIcon}
            value={claimInputs.diagnosis}
            onChange={(e) => handleSelectChange(e.target.value, "diagnosis")}
          />
          <TextField
            label="Provisional Amount"
            Icon={IndianRupee}
            inputMode="decimal"
            value={claimInputs.provisionalAmount}
            onChange={(e) => handleSelectChange(e.target.value, "provisionalAmount")}
            error={amountProblem(claimInputs.provisionalAmount)}
          />
          {/* the client's own claim identifier, separate from our refNumber;
              not unique -- their data repeats it */}
          <TextField
            label="Claim Number (External)"
            Icon={UserIcon}
            value={claimInputs.externalClaimNo}
            onChange={(e) => handleSelectChange(e.target.value, "externalClaimNo")}
          />
        </div>

        <div className="my-5">
          {showDescription || claimInputs.description ? (
            <TextAreaField
              label="Remark"
              value={claimInputs.description}
              onChange={(e) => handleSelectChange(e.target.value, "description")}
            />
          ) : (
            <button
              type="button"
              onClick={() => setShowDescription(true)}
              className="flex items-center gap-1 text-sm font-semibold text-blue-600 hover:underline"
            >
              <Plus className="w-4 h-4" /> Add remark
            </button>
          )}
        </div>

        <CreateEditUser
          open={openHospitalDialog}
          onOpenChange={setOpenHospitalDialog}
          isEditMode={false}
          title="Add Hospital"
        >
          <CreateUser
            userData={null}
            setUserData={() => {}}
            setOpenDialog={setOpenHospitalDialog}
            fetchUsers={fetchHospitals}
            defaultRole="HOSPITAL"
            disableRole={true}
            onSuccess={(createdUser) => {
              handleSelectChange(createdUser.id, "hospitalId");
              setOpenHospitalDialog(false);
              fetchHospitals();
            }}
          />
        </CreateEditUser>

        {claimInputs?.isPreAuth && (
          <FileDrag title={"Pre Auth"} multiple remarks={false} onChange={handleFileChange} name={"PRE_AUTH"} claimInputs={asArray(claimInputs?.PRE_AUTH)} />
        )}
        <FileDrag title={"ICP "} multiple remarks={false} onChange={handleFileChange} name={"ICP"} claimInputs={asArray(claimInputs?.ICP)} />
        <FileDrag title={"Clinic Paper"} multiple remarks={false} onChange={handleFileChange} name={"CLINIC_PAPER"} claimInputs={asArray(claimInputs?.CLINIC_PAPER)} />
        <FileDrag title={"Past Investigation"} multiple remarks={false} onChange={handleFileChange} name={"PAST_INVESTIGATION"} claimInputs={asArray(claimInputs?.PAST_INVESTIGATION)} />
        <FileDrag title={"Current Investigation"} multiple remarks={false} onChange={handleFileChange} name={"CURRENT_INVESTIGATION"} claimInputs={asArray(claimInputs?.CURRENT_INVESTIGATION)} />
        <FileDrag
          title={"Misc Documents "}
          multiple={true}
          onChange={handleFileChange}
          name={"OTHER"}
          claimInputs={asArray(claimInputs?.OTHER)}
          onRemarkChange={(fileName, remark) => setClaimInputs((prev) => setRemark(prev, "OTHER", fileName, remark))}
        />

        <TextAreaField
          fieldClassName="mt-5"
          label="Additional Notes"
          value={claimInputs.additionalNotes}
          onChange={(e) => handleSelectChange(e.target.value, "additionalNotes")}
        />

        <div className={"mt-6 flex flex-wrap justify-end gap-3 pb-2"}>
          <Button className="text-[#3E79D6]" variant="outline" onClick={() => router.push(lastListUrl("/claims"))}>
            Cancel
          </Button>
          {claimInputs.status == "" && (
            <Button
              disabled={loading}
              onClick={() => save("DRAFT")}
              variant="outline"
              className="text-[#3E79D6]"
            >
              Save as Draft
            </Button>
          )}
          {claimInputs.status === "DRAFT" ? (
            <>
              <Button
                disabled={loading}
                onClick={() => save("PENDING")}
                className="bg-[#3E79D6] px-4"
              >
                Create Claim
              </Button>
              <Button
                disabled={loading}
                onClick={() => save()}
                className="bg-[#3E79D6] px-4"
              >
                Update Draft
              </Button>
            </>
          ) : (
            <Button
              disabled={loading}
              onClick={() => save(claimInputs.status)}
              className="bg-[#3E79D6] px-4"
            >
              {isEditMode ? "Update Claim" : "Create Claim"}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
