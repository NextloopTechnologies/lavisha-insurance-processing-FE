"use client";

import SidebarLayout from "@/components/SidebarLayout";
import { toast } from "sonner";
import { createClaims } from "@/services/claims";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { apiMessage } from "@/lib/apiError";
import { lastListUrl } from "@/lib/listUrl";
import LoadingOverlay from "@/components/LoadingOverlay";
import CreateClaim from "@/components/CreateClaim";
import { startOfTodayISO } from "@/lib/utils";
import { CLAIM_DOC_TYPES, collectDocuments } from "@/lib/claimDocuments";

export default function NewClaimsContent() {
  const [loading, setLoading] = useState(false);
  const [claimInputs, setClaimInputs] = useState({
    isPreAuth: false,
    patientName: "",
    hospitalId: "",
    doctorName: "DR. ",
    tpaName: "",
    insuranceCompany: "",
    status: "",
    description: "",
    PRE_AUTH: "",
    OTHER: "",
    additionalNotes: "",
    PAST_INVESTIGATION: "",
    CURRENT_INVESTIGATION: "",
    CLINIC_PAPER: "",
    ICP: "",
    dateOfAdmission: startOfTodayISO(),
    diagnosis: "",
    provisionalAmount: "",
    externalClaimNo: "",
  });
  const router = useRouter();
const handleCreateClaim = async (value = null) => {
  try {
    const {
      CLINIC_PAPER,
      PAST_INVESTIGATION,
      CURRENT_INVESTIGATION,
      OTHER,
      ICP,
      PRE_AUTH,
      status,
      ...others
    } = claimInputs;

    const documents = collectDocuments(claimInputs, CLAIM_DOC_TYPES);

    const payload = { ...others, documents };

    setLoading(true);
    const res = await createClaims(value ? { ...payload, status: value } : payload);
    if (res?.status == 201) {
      toast.success("Claim created successfully!");
      router.push(lastListUrl("/claims"));
    }
  } catch (error) {
    console.error("Upload error:", error);
    toast.error(apiMessage(error, "Failed to create claim. Please try again."));
  } finally {
    setLoading(false);
  }
};

  return (
    <SidebarLayout>
      {loading && <LoadingOverlay />}
      <CreateClaim
        handleCreateClaim={handleCreateClaim}
        loading={loading}
        setLoading={setLoading}
        claimInputs={claimInputs}
        setClaimInputs={setClaimInputs}
      />
    </SidebarLayout>
  );
}
