export type StatCard = { label: string; value: string; amountLabel: string; amount: string };

/** One tile for the count and one for the amount of the same claims. */
export default function DasboardStatCard({ label, value, amountLabel, amount }: StatCard) {
  return (
    <div className="grid min-w-0 grid-cols-2 gap-3 sm:grid-cols-1">
      <Tile label={label} value={value} />
      <Tile label={amountLabel} value={amount} />
    </div>
  );
}

function Tile({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex min-w-0 flex-col justify-center rounded-lg bg-[#E2EDFF] p-3 md:p-4">
      <p className="break-words text-base font-bold sm:text-lg tabular-nums md:text-xl">{value}</p>
      <p className="mt-1 text-sm text-gray-600">{label}</p>
    </div>
  );
}
