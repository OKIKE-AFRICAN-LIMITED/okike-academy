/** Small helpers shared by the admin screens (browser only). */

export const inputCls =
  "w-full h-10 px-3 rounded-lg border border-[#d9d9d3] bg-white text-sm text-[#0e0e0e] placeholder:text-[#9a9a93] focus:outline-none focus-visible:border-[#0e0e0e] focus-visible:ring-2 focus-visible:ring-[#0e0e0e]/10";
export const textareaCls =
  "w-full px-3 py-2.5 rounded-lg border border-[#d9d9d3] bg-white text-sm leading-relaxed text-[#0e0e0e] placeholder:text-[#9a9a93] focus:outline-none focus-visible:border-[#0e0e0e] focus-visible:ring-2 focus-visible:ring-[#0e0e0e]/10";
export const labelCls = "block text-[13px] font-semibold text-[#0e0e0e] mb-1.5";
export const iconBtn =
  "inline-flex items-center justify-center w-8 h-8 rounded-lg text-[#595954] hover:bg-[#f2f2ec] hover:text-[#0e0e0e] disabled:opacity-30 disabled:hover:bg-transparent focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#0e0e0e]";

/** JSON request that throws the server's error message on failure. */
export async function api<T = Record<string, unknown>>(url: string, method: string, body?: unknown): Promise<T> {
  const res = await fetch(url, {
    method,
    headers: body === undefined ? undefined : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((data as { error?: string }).error || `Request failed (${res.status})`);
  return data as T;
}

/** Uploads straight from the browser to Cloudinary with a server signature. */
export async function uploadFile(
  file: File,
  kind: "video" | "image",
  onProgress: (pct: number) => void
): Promise<string> {
  const { uploadUrl, fields } = await api<{ uploadUrl: string; fields: Record<string, string> }>(
    "/api/uploads/sign",
    "POST",
    { kind }
  );
  const form = new FormData();
  Object.entries(fields).forEach(([k, v]) => form.append(k, v));
  form.append("file", file);
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", uploadUrl);
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgress(Math.round((e.loaded / e.total) * 100));
    };
    xhr.onload = () => {
      try {
        const data = JSON.parse(xhr.responseText);
        if (xhr.status >= 200 && xhr.status < 300 && data.secure_url) resolve(data.secure_url);
        else reject(new Error(data.error?.message || "Upload failed"));
      } catch {
        reject(new Error("Upload failed"));
      }
    };
    xhr.onerror = () => reject(new Error("Upload failed. Check your connection and try again."));
    xhr.send(form);
  });
}

export const errMsg = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong");
