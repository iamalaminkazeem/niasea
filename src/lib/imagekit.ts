import "server-only";

/** Server-side upload to ImageKit. The private key never reaches the browser. */
export async function uploadToImageKit(file: File, folder = "/products") {
  const allowed = ["image/jpeg", "image/png", "image/webp"];
  if (!allowed.includes(file.type)) throw new Error("Only JPEG, PNG or WebP images are allowed");
  if (file.size > 8 * 1024 * 1024) throw new Error("Each image must be 8MB or smaller");

  const form = new FormData();
  form.append("file", file);
  form.append("fileName", file.name.replace(/[^a-zA-Z0-9._-]/g, "_"));
  form.append("folder", folder);
  form.append("useUniqueFileName", "true");

  const res = await fetch("https://upload.imagekit.io/api/v1/files/upload", {
    method: "POST",
    headers: { Authorization: "Basic " + Buffer.from(`${process.env.IMAGEKIT_PRIVATE_KEY}:`).toString("base64") },
    body: form,
  });
  const json: any = await res.json();
  if (!res.ok) throw new Error(json?.message ?? "Image upload failed");
  return { url: json.url as string, filePath: json.filePath as string, fileId: json.fileId as string };
}

export async function deleteFromImageKit(fileId: string) {
  await fetch(`https://api.imagekit.io/v1/files/${fileId}`, {
    method: "DELETE",
    headers: { Authorization: "Basic " + Buffer.from(`${process.env.IMAGEKIT_PRIVATE_KEY}:`).toString("base64") },
  });
}
