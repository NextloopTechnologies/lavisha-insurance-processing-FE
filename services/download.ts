import api from "@/lib/axios";

/** Downloads a file the API builds and saves it under `fileName`. */
export async function downloadFile(url: string, fileName: string) {
  const { data } = await api.get(url, { responseType: "blob" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(data);
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
}
