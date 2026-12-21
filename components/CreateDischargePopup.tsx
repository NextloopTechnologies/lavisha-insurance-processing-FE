import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useState, useEffect } from "react";
import { bulkDeleteFiles, uploadManyFiles } from "@/services/files";
import { appendUploads, removeFromSlot, toApiDocument } from "@/lib/claimDocuments";
import FileDrag from "./FileDrag";
import { updateClaims } from "@/services/claims";
import { ParamValue } from "next/dist/server/request/params";
import LoadingOverlay from "./LoadingOverlay";
import { StatusType } from "@/types/claims";
import { toast } from "sonner";
import { DatePicker2 } from "./DatePicker2";
import { TextAreaField } from "./Field";
import AmountFields from "./AmountFields";
import { apiMessage } from "@/lib/apiError";
import { AmountInputs, DISCHARGE_AMOUNTS, amountProblems, changedAmounts, dischargeInputs } from "@/lib/claimMoney";
interface CreateSettlementPopupProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit?: (data: { name: string; age: number; image?: string }) => void;
  defaultData?: { name: string; age: number; image?: string; url?: string };
  isEditMode?: boolean;
  selectedTab: string;
  data?: any;
  claimId: ParamValue;
  updateClaimStatusAfterModalSuccess?: (status: StatusType) => Promise<void>;
  setModalProcessingStatus?: (value: "") => void;
  fetchClaimsById: any;
}

export default function CreateDischargePopup({
  open,
  onOpenChange,
  onSubmit,
  defaultData,
  isEditMode = false,
  selectedTab,
  data,
  claimId,
  updateClaimStatusAfterModalSuccess,
  setModalProcessingStatus,
  fetchClaimsById
}: CreateSettlementPopupProps) {
  const [loading, setLoading] = useState(false);
  const [amounts, setAmounts] = useState<AmountInputs>({});
  const [claimInputs, setClaimInputs] = useState<any>({
    isPreAuth: false,
    patientId: "",
    doctorName: "Dr. ",
    tpaName: "",
    insuranceCompany: "",
    status: StatusType.DISCHARGE_INITIATED,
    description: "",
    preAuth: "",
    OTHER: "",
    additionalNotes: "",
    PAST_INVESTIGATION: "",
    CURRENT_INVESTIGATION: "",
    CLINIC_PAPER: "",
    ICP: "",
    SETTLEMENT_LETTER: "",
    DISCHARGE_OTHER: [],
    dischargeSummary: "",
    dateOfDischarge: "",
  });
  useEffect(() => {
    if (!data) return;
    setAmounts(dischargeInputs(data));

    const documentMap = data.documents.reduce((acc, doc) => {
      //  Handle both OTHER and DISCHARGE_OTHER as arrays
      if (doc.type === "OTHER" || doc.type === "DISCHARGE_OTHER") {
        acc[doc.type] = acc[doc.type] || [];
        acc[doc.type].push({
          id: doc.id,
          fileName: doc.fileName,
          type: doc.type,
          remark: doc.remark,
          url: doc.url,
        });
      } else {
        acc[doc.type] = {
          id: doc.id,
          fileName: doc.fileName,
          type: doc.type,
          url: doc.url,
        };
      }
      return acc;
    }, {});

    setClaimInputs({
      isPreAuth: data.isPreAuth,
      patientId: data.patientId,
      doctorName: data.doctorName,
      tpaName: data.tpaName,
      insuranceCompany: data.insuranceCompany,
      status: data.status,
      description: data.description,
      preAuth: "",
      additionalNotes: data.additionalNotes || "",
      OTHER: documentMap.OTHER || [],
      CLINIC_PAPER: documentMap.CLINIC_PAPER || "",
      ICP: documentMap.ICP || "",
      CURRENT_INVESTIGATION: documentMap.CURRENT_INVESTIGATION || "",
      PAST_INVESTIGATION: documentMap.PAST_INVESTIGATION || "",
      SETTLEMENT_LETTER: documentMap.SETTLEMENT_LETTER || "",
      DISCHARGE_OTHER: documentMap.DISCHARGE_OTHER || [],
      dischargeSummary: data?.dischargeSummary,
      dateOfDischarge: data?.dateOfDischarge || "",
    });
  }, [data]);
  const handleSelectChange = (value: string | boolean, name: string) => {
    setClaimInputs((prev) => {
      return {
        ...prev,
        [name]: value,
      };
    });
  };

  const handleFileChange = async (value, name, multiple) => {
    if (name === "remove") {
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

  const handleCreateClaim = async () => {
    if (Array.isArray(claimInputs.DISCHARGE_OTHER) && claimInputs.DISCHARGE_OTHER.length > 0) {
      const missingRemark = claimInputs.DISCHARGE_OTHER.some(
      (file) => !file.remark || file.remark.trim() === "" || file.remark === "custom remark"
    );
    if (missingRemark) {
      toast.error("Please add a note for all miscellaneous documents.");
      return;
    }
  }
    if (Object.keys(amountProblems(amounts, data, DISCHARGE_AMOUNTS)).length) {
      toast.error("Correct the amounts marked in red.");
      return;
    }
    try {
      const {
        CLINIC_PAPER,
        PAST_INVESTIGATION,
        CURRENT_INVESTIGATION,
        OTHER,
        ICP,
        preAuth,
        status,
        description,
        dischargeSummary,
        SETTLEMENT_LETTER,
        DISCHARGE_OTHER,
        ...others
      } = claimInputs;


      const documents = [
        ...(Array.isArray(DISCHARGE_OTHER) ? DISCHARGE_OTHER.map(toApiDocument) : []),
        ...(Array.isArray(OTHER) ? OTHER.map(toApiDocument) : []),
      ].filter(Boolean);

      const payload = {
        ...others,
        dischargeSummary,
        ...changedAmounts(amounts, data, DISCHARGE_AMOUNTS),
        dateOfDischarge: claimInputs.dateOfDischarge,
        // starting discharge sets the status; editing discharge details later keeps it
        ...(!isEditMode && { status: StatusType.DISCHARGE_INITIATED }),
        documents,
      };

      setLoading(true);
      const res = await updateClaims(payload, claimId);
      if (res?.status == 200) {
        await updateClaimStatusAfterModalSuccess(StatusType.DISCHARGE_INITIATED);
        onOpenChange(!open);
        fetchClaimsById();
        toast.success("Updated Claim with Discharge!");
      }
    } catch (error) {
      toast.error(apiMessage(error, "Failed to update claim with discharge!"));
      console.error("Upload error:", error);
    } finally {
      setLoading(false);
    }
  };
  const handleClose = () => {
    setModalProcessingStatus?.("")
    onOpenChange(!open);
  };


  return (
    <>
      {loading && <LoadingOverlay />}
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-h-[90vh] grid-rows-[auto_minmax(0,1fr)] sm:max-w-5xl text-center p-4 sm:p-8 rounded-lg">
          <DialogHeader>
            <DialogTitle>
              {isEditMode ? `Edit ${selectedTab}` : `Create ${selectedTab}`}
            </DialogTitle>
          </DialogHeader>
          <div className="w-full overflow-y-auto px-1">
            <div className="bg-white w-full mx-auto pt-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-4 gap-y-5">
                <DatePicker2
                  label="Discharge Date"
                  date={claimInputs.dateOfDischarge ? new Date(claimInputs.dateOfDischarge) : undefined}
                  onChange={(date) =>
                    handleSelectChange(date ? date.toISOString() : "", "dateOfDischarge")
                  }
                  disableFuture
                  disableBefore={data?.dateOfAdmission ? new Date(data.dateOfAdmission) : undefined}
                />
                <AmountFields
                  labels={DISCHARGE_AMOUNTS}
                  values={amounts}
                  claim={data}
                  onChange={(field, value) => setAmounts((prev) => ({ ...prev, [field]: value }))}
                />
              </div>

              <TextAreaField
                fieldClassName="my-5"
                label="Discharge Summary"
                value={claimInputs.dischargeSummary}
                onChange={(e) => handleSelectChange(e.target.value, "dischargeSummary")}
              />

              {/* Upload Fields */}

              <FileDrag
                title={
                  "Discharge Documents (Discharge Summary,Final Bill,OT notes in case of surgery)"
                }
                multiple={true}
                onChange={handleFileChange}
                name={"DISCHARGE_OTHER"}
                onRemarkChange={(fileName, remark) => {
                setClaimInputs((prev) => ({
                  ...prev,
                  DISCHARGE_OTHER: Array.isArray(prev.DISCHARGE_OTHER)
                    ? prev.DISCHARGE_OTHER.map((file) =>
                        (file?.fileName === fileName || file?.name === fileName)
                          ? { ...file, remark }
                          : file
                      )
                    : prev.DISCHARGE_OTHER,
                }));
              }}
                claimInputs={Array.isArray(claimInputs?.DISCHARGE_OTHER) ? claimInputs?.DISCHARGE_OTHER : []}
              />

              {/* Action Buttons */}
              <div className="mt-6 flex justify-end space-x-4">
                <Button
                  onClick={handleClose}
                  className="text-[#3E79D6]"
                  variant="outline"
                >
                  Cancel
                </Button>

                <Button
                  onClick={handleCreateClaim}
                  className="bg-[#3E79D6] px-4"
                >
                  {isEditMode ? `Edit ${selectedTab}` : `Create ${selectedTab}`}
                </Button>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
