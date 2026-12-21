import { StatusType } from "@/types/claims";
import { STATUS_NAMES } from "@/lib/claimStatus";
import {
  dashboardImage,
  pendingIcon,
  send1Icon,
  draftIcon,
  faqIcon,
  approveIcon,
  cancelIcon,
  growthIcon,
  dischargeIcon,
  settledIcon,
  dashboardActive,
  claim,
  claimActive,
  patient,
  patientActive,
} from "../assets";

const dashboardItem = { label: "Dashboard", path: "/", icon: dashboardImage, activeIcon: dashboardActive };
const claimsItem = { label: "Claims", path: "/claims", icon: claim, activeIcon: claimActive };
const invoicesItem = { label: "Invoices", path: "/invoices", icon: claim, activeIcon: claimActive };
const managerChatItem = { label: "Manager Chat", path: "/manager-chat", icon: patient, activeIcon: patientActive };
const userItem = { label: "User", path: "/user", icon: patient, activeIcon: patientActive };

// middleware.ts decides who may open each of these
const larishaMenu = [dashboardItem, claimsItem, invoicesItem, managerChatItem, userItem];
export const navItems = [
  { role: "HOSPITAL", menu: [dashboardItem, claimsItem] },
  { role: "HOSPITAL_MANAGER", menu: [dashboardItem, claimsItem, managerChatItem] },
  { role: "SUPER_ADMIN", menu: larishaMenu },
  { role: "ADMIN", menu: larishaMenu },
];

// display order; names and transitions live in lib/claimStatus
export const statusOptions = [
  { name: STATUS_NAMES[StatusType.DRAFT], icon: draftIcon, key: StatusType.DRAFT },
  { name: STATUS_NAMES[StatusType.PENDING], icon: pendingIcon, key: StatusType.PENDING },
  { name: STATUS_NAMES[StatusType.SENT_TO_TPA], icon: send1Icon, key: StatusType.SENT_TO_TPA },
  { name: STATUS_NAMES[StatusType.APPROVED], icon: approveIcon, key: StatusType.APPROVED },
  { name: STATUS_NAMES[StatusType.QUERIED], icon: faqIcon, key: StatusType.QUERIED },
  { name: STATUS_NAMES[StatusType.QUERY_REPLY_SENT], icon: send1Icon, key: StatusType.QUERY_REPLY_SENT },
  { name: STATUS_NAMES[StatusType.ENHANCEMENT], icon: growthIcon, key: StatusType.ENHANCEMENT },
  { name: STATUS_NAMES[StatusType.DENIED], icon: cancelIcon, key: StatusType.DENIED },
  { name: STATUS_NAMES[StatusType.DISCHARGE_INITIATED], icon: dischargeIcon, key: StatusType.DISCHARGE_INITIATED },
  { name: STATUS_NAMES[StatusType.DISCHARGE_SENT], icon: send1Icon, key: StatusType.DISCHARGE_SENT },
  { name: STATUS_NAMES[StatusType.DISCHARGED], icon: approveIcon, key: StatusType.DISCHARGED },
  { name: STATUS_NAMES[StatusType.SETTLEMENT_INITIATED], icon: pendingIcon, key: StatusType.SETTLEMENT_INITIATED },
  { name: STATUS_NAMES[StatusType.SETTLED], icon: settledIcon, key: StatusType.SETTLED },
  // Larisha's own invoicing; getStatusVisibility drops these for hospital users
  { name: STATUS_NAMES[StatusType.INVOICE_RAISED], icon: pendingIcon, key: StatusType.INVOICE_RAISED },
  { name: STATUS_NAMES[StatusType.INVOICE_SETTLED], icon: settledIcon, key: StatusType.INVOICE_SETTLED },
  { name: STATUS_NAMES[StatusType.CASHLESS_NOT_UTILIZED], icon: cancelIcon, key: StatusType.CASHLESS_NOT_UTILIZED },
  { name: STATUS_NAMES[StatusType.NOT_AVAILABLE], icon: pendingIcon, key: StatusType.NOT_AVAILABLE },
];

export const documents = [
  { type: "Document Type 1", icon: true },
  { type: "Document Type 2", icon: true },
  { type: "Document Type 3", icon: false },
  { type: "Document Type 4", icon: false },
  { type: "Document Type 5", icon: false },
  { type: "Document Type 6", icon: false },
  { type: "Misc Document", icon: false },
  { type: "More Document", icon: false },
];

export const TPA_OPTIONS = [
  "PARAMOUNT TPA",
  "RAKSHA TPA",
  "MD INDIA",
  "MEDI ASSIST",
  "HEALTH INDIA TPA",
  "FAMILY HEALTH TPA",
  "VIDAL HEALTH TPA",
  "GENINS INDIA TPA",
  "HEALTH INSURANCE TPA",
  "VIPULMEDCORP TPA",
  "HERITAGE TPA",
  "GOOD HEALTH INDIA TPA",
  "MEDSAVE TPA",
  "Anmol Medicare",
  "Ericson TPA",
  "United Healthcare Parekh",
  "East West TPA",
  "PARK MEDICLAIM",
  "SAFEWAY",
  "VOLO",
];

export const INSURANCE_COMPANIES = [
  "STAR HEALTH",
  "IFFCO TOKIO",
  "MS CHOLAMANDALAM",
  "CARE HEALTH",
  "ICICI LOMBARD",
  "FUTURE GENERALI",
  "Aditya Birla",
  "TATA AIG",
  "Universal Sompo",
  "Niva Bupa",
  "MANIPAL CIGNA",
  "Navi General",
  "Bajaj Allianz",
  "HDFC Ergo",
  "Liberty General Insurance",
  "Reliance Ceda",
  "ACKO GENERAL INSURANCE",
  "CHOLA MS",
  "GO DIGIT",
  "ICICI PRUDENTIAL",
  "KOTAK",
  "MAGMA",
  "RAHEJA QBE GENERAL INSURANCE",
  "RELIANCE GENERAL INSURANCE",
  "SBI GENERAL INS",
  "ROYAL SUNDARAM",
  "NEW INDIA INSURANCE COMP",
  "ORIENTAL INSURANCE COMP",
  "NATIONAL INSURANCE COMP",
  "UNITED INDIA INSURANCE COMP",
];
