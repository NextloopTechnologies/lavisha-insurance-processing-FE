import { doctorBriefcase, editIcon, userRound } from "@/assets";
import Image from "next/image";
// add import at top
import RateListDocs from "@/components/RateListDocs";
import Cookies from "js-cookie";
import { formatRaisedDate } from "@/lib/utils";
const SETTLEMENT_MONEY_ROWS = [
  { field: "grossAmount", label: "Gross Amount" },
  { field: "netAmount", label: "Net Amount" },
  { field: "discount", label: "Discount" },
  { field: "coPay", label: "Co-Pay" },
  { field: "paidByInsured", label: "Paid by Insured" },
];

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
      {/* {show?.settlementAmount && (
        <div className="col-span-2 p-4 border rounded-md bg-white">
          <label className="text-xs text-gray-500">Settlement Amount</label>
          <p className="text-sm mt-1 text-gray-700">{data?.settlementAmount}</p>
        </div>
      )} */}
      {show?.settlementAmount && (
        <div className="col-span-2 p-4 border rounded-md bg-white">
          <label className="text-xs text-gray-500">Approved / Settled Amount</label>
          {/* older claims may only have it under totalApproval */}
          <p className="text-sm mt-1 text-gray-700">{data?.settlementAmount || data?.totalApproval}</p>
        </div>
      )}
      {show?.totalBill && (
        <div className="col-span-2 p-4 border rounded-md bg-white">
          <label className="text-xs text-gray-500">Total Bill</label>
          <p className="text-sm mt-1 text-gray-700">{data?.totalBill}</p>
        </div>
      )}

      {show?.tds && (
        <div className="col-span-2 p-4 border rounded-md bg-white">
          <label className="text-xs text-gray-500">TDS</label>
          <p className="text-sm mt-1 text-gray-700">
            {data?.tds}
          </p>
        </div>
      )}

      {show?.deduction && (
        <div className="col-span-2 p-4 border rounded-md bg-white">
          <label className="text-xs text-gray-500">Deduction</label>
          <p className="text-sm mt-1 text-gray-700">
            {data?.deduction}
          </p>
        </div>
      )}

      {/* settlement money from the claims load; the API sends these Decimal
          columns as strings, so they render as they come */}
      {show?.settlementMoney &&
        SETTLEMENT_MONEY_ROWS.map(({ field, label }) =>
          data?.[field] === null || data?.[field] === undefined ? null : (
            <div key={field} className="col-span-2 p-4 border rounded-md bg-white">
              <label className="text-xs text-gray-500">{label}</label>
              <p className="text-sm mt-1 text-gray-700">{data[field]}</p>
            </div>
          )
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
