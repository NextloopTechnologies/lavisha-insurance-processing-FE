import { doctorBriefcase, editIcon, userRound } from "@/assets";
import Image from "next/image";
// add import at top
import RateListDocs from "@/components/RateListDocs";
import Cookies from "js-cookie";
import { formatRaisedDate } from "@/lib/utils";
import { DISCHARGE_AMOUNTS, SETTLEMENT_AMOUNTS, formatAmount } from "@/lib/claimMoney";

const SETTLEMENT_ROWS = { ...SETTLEMENT_AMOUNTS, grossAmount: "Gross Amount" };

export default function PatientDetails({ data, show }) {
  const userData = [
    ...(show?.name
      ? [
        {
          key: "Name",
          value: data?.patient?.name,
        },
      ]
      : []),

    ...(show?.drName
      ? [
        {
          key: "Dr. Name",
          value: data?.doctorName,
        },
      ]
      : []),

    ...(show?.tpaName
      ? [
        {
          key: "TPA Name",
          value: data?.tpaName || "—",
        },
      ]
      : []),

    ...(show?.tpaName
      ? [
        {
          key: "Insurance company",
          value: data?.insuranceCompany || "—",
        },
      ]
      : []),
    ...(show?.noOfDays
      ? [
        {
          key: "Number of Days",
          value: data?.numberOfDays,
        },
      ]
      : []),
  ];
  return (
    <div className="grid grid-cols-2 gap-4 mt-4">
      {userData?.map(({ key, value }, idx) => (
        <div key={idx} className="p-4 border rounded-md bg-white">
          <div className="flex gap-x-4">
            <span className="mt-1">
              <Image
                src={key === "Dr. Name" ? doctorBriefcase : userRound}
                alt="User Icon"
                width={20}
                height={20}
              />
            </span>
            <div>
              <div className="text-xs text-gray-500 ">{key}</div>
              <label className="font-medium">{value}</label>
            </div>
          </div>
        </div>
      ))}

      {show?.description && (
        <div className="col-span-2 p-4 border rounded-md bg-white">
          <label className="text-xs text-gray-500">Remark</label>
          <p className="text-sm mt-1 text-gray-700">{data?.description}</p>
        </div>
      )}
      {/* entered in the discharge popup; was saved but never shown */}
      {show?.dischargeDate && (
        <div className="col-span-2 p-4 border rounded-md bg-white">
          <label className="text-xs text-gray-500">Discharge Date</label>
          <p className="text-sm mt-1 text-gray-700">
            {data?.dateOfDischarge ? formatRaisedDate(data.dateOfDischarge) : "—"}
          </p>
        </div>
      )}
      {show?.dischargeSummary && (
        <div className="col-span-2 p-4 border rounded-md bg-white">
          <label className="text-xs text-gray-500">Discharge Summary</label>
          <p className="text-sm mt-1 text-gray-700">{data?.dischargeSummary}</p>
        </div>
      )}

      {show?.settlementSummary && (
        <div className="col-span-2 p-4 border rounded-md bg-white">
          <label className="text-xs text-gray-500">Settlement Summary</label>
          <p className="text-sm mt-1 text-gray-700">
            {data?.settlementSummary}
          </p>
        </div>
      )}
      {show?.actualQuotedAmount && (
        <div className="col-span-2 p-4 border rounded-md bg-white">
          <label className="text-xs text-gray-500">Actual Quoted Amount</label>
          <p className="text-sm mt-1 text-gray-700">
            {data?.actualQuotedAmount}
          </p>
        </div>
      )}
      {show?.amounts && (
        <dl className="col-span-2 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Object.entries(show.amounts === "settlement" ? SETTLEMENT_ROWS : DISCHARGE_AMOUNTS).map(([field, label]) => (
            <div key={field} className="rounded-md border bg-white p-4">
              <dt className="text-xs text-gray-500">{label}</dt>
              <dd className="mt-1 text-sm font-medium text-gray-700">{formatAmount(data?.[field])}</dd>
            </div>
          ))}
          {show.amounts === "settlement" && (
            <div className="rounded-md border bg-white p-4">
              <dt className="text-xs text-gray-500">Transaction ID</dt>
              <dd className="mt-1 break-words text-sm font-medium text-gray-700">{data?.transactionId || "—"}</dd>
            </div>
          )}
        </dl>
      )}

      {show?.additionalNotes && (
        <div className="col-span-2 p-4 border rounded-md bg-white">
          <label className="text-xs text-gray-500">Additional Notes</label>
          <p className="text-sm mt-1 text-gray-700">
            {data?.additionalNotes || data?.notes}
          </p>
        </div>
      )}
    </div>
  );
}
