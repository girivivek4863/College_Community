import { v2 as cloudinary, UploadApiResponse, UploadApiErrorResponse } from "cloudinary";
import { Readable } from "stream";

// Configure Cloudinary from environment variables
// Supports either CLOUDINARY_URL or individual credentials
if (process.env.CLOUDINARY_URL) {
  cloudinary.config({
    cloudinary_url: process.env.CLOUDINARY_URL,
    secure: true,
  });
} else {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true,
  });
}

export interface CloudinaryUploadResult {
  secure_url: string;
  public_id: string;
  format?: string;
  resource_type: string;
  bytes: number;
}

export interface UploadOptions {
  folder?: string;
  resource_type?: "auto" | "image" | "raw" | "video";
  mimeType?: string;
  filename?: string;
}

/**
 * Determines the optimal Cloudinary resource_type based on MIME type and file extension.
 * Non-image documents (PDFs, Word, Excel, text) must use 'raw' so Cloudinary
 * does not apply image rasterization/compression that breaks PDF viewing.
 */
function resolveResourceType(
  options?: UploadOptions
): "image" | "raw" | "video" | "auto" {
  // 1. Explicit override if provided (and not 'auto')
  if (options?.resource_type && options.resource_type !== "auto") {
    return options.resource_type;
  }

  const mime = options?.mimeType?.toLowerCase().trim() || "";
  const filename = options?.filename?.toLowerCase().trim() || "";
  const ext = filename.split(".").pop() || "";

  // 2. Detect PDFs and non-image documents -> MUST be 'raw'
  if (
    mime === "application/pdf" ||
    mime.includes("pdf") ||
    ext === "pdf" ||
    ext === "doc" ||
    ext === "docx" ||
    ext === "xls" ||
    ext === "xlsx" ||
    ext === "ppt" ||
    ext === "pptx" ||
    ext === "txt" ||
    ext === "csv" ||
    mime.includes("officedocument") ||
    mime.includes("msword") ||
    mime.includes("presentation") ||
    mime.includes("spreadsheet")
  ) {
    return "raw";
  }

  // 3. Detect Images -> 'image'
  if (
    mime.startsWith("image/") ||
    ["jpg", "jpeg", "png", "webp", "gif", "svg", "bmp", "avif"].includes(ext)
  ) {
    return "image";
  }

  // 4. Detect Video / Audio -> 'video'
  if (
    mime.startsWith("video/") ||
    mime.startsWith("audio/") ||
    ["mp4", "webm", "mov", "avi", "mp3", "wav"].includes(ext)
  ) {
    return "video";
  }

  // Fallback to auto
  return "auto";
}

/**
 * Uploads a file buffer to Cloudinary using upload_stream with a Readable stream.
 *
 * For RAW files (like PDFs), Cloudinary does NOT automatically append an extension.
 * To ensure browser PDF viewers (like Chrome) recognize the file, the public_id
 * explicitly includes the extension (e.g. .pdf), and unique_filename is set to false
 * so Cloudinary doesn't append random hashes after the extension.
 */
export async function uploadToCloudinary(
  fileBuffer: Buffer,
  options?: UploadOptions
): Promise<CloudinaryUploadResult> {
  const targetResourceType = resolveResourceType(options);

  return new Promise((resolve, reject) => {
    // Extract file extension and clean base name
    const rawFilename = options?.filename || "";
    const lastDot = rawFilename.lastIndexOf(".");
    const ext = lastDot !== -1 ? rawFilename.substring(lastDot + 1).toLowerCase() : "";
    const baseName = lastDot !== -1 ? rawFilename.substring(0, lastDot) : rawFilename;
    const sanitizedBase = baseName.replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 80) || "document";

    // Generate unique timestamp/random token to guarantee uniqueness
    const uniqueToken = `${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;

    let publicId: string;
    let fileExt = "";
    if (targetResourceType === "raw") {
      // For RAW files: Explicitly append extension to public_id
      fileExt = ext || (options?.mimeType === "application/pdf" ? "pdf" : "bin");
      publicId = `${sanitizedBase}_${uniqueToken}.${fileExt}`;
    } else {
      // For IMAGES: Cloudinary automatically manages format extensions
      publicId = `${sanitizedBase}_${uniqueToken}`;
    }

    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder: options?.folder || "college-community",
        resource_type: targetResourceType,
        public_id: publicId,
        use_filename: false,
        unique_filename: false, // Prevents Cloudinary from appending hashes AFTER the .pdf extension
        overwrite: true,
        type: "upload",
        access_mode: "public",
      },
      (
        error: UploadApiErrorResponse | undefined,
        result: UploadApiResponse | undefined
      ) => {
        if (error || !result) {
          console.error("[Cloudinary] Upload stream error:", error);
          return reject(
            error || new Error("Cloudinary upload failed: empty response")
          );
        }

        let secureUrl = result.secure_url;
        // Verify raw PDF URLs end with .pdf for Chrome viewer compatibility
        if (
          targetResourceType === "raw" &&
          (fileExt === "pdf" || ext === "pdf" || options?.mimeType === "application/pdf")
        ) {
          if (!secureUrl.toLowerCase().endsWith(".pdf")) {
            secureUrl = `${secureUrl}.pdf`;
          }
        }

        console.log(`[Cloudinary] Successfully uploaded ${targetResourceType} asset:`, {
          public_id: result.public_id,
          bytes: result.bytes,
          secure_url: secureUrl,
        });

        resolve({
          secure_url: secureUrl,
          public_id: result.public_id,
          format: result.format || fileExt || ext,
          resource_type: result.resource_type,
          bytes: result.bytes,
        });
      }
    );

    // Pipe raw binary Buffer via a Node.js Readable stream into Cloudinary upload_stream
    const readable = Readable.from(fileBuffer);
    readable.on("error", (err) => {
      console.error("[Cloudinary] Readable stream error:", err);
      reject(err);
    });
    readable.pipe(uploadStream);
  });
}

/**
 * Generates an authenticated download URL for private or restricted assets.
 */
export function getPrivateDownloadUrl(publicId: string, format = "pdf"): string {
  return cloudinary.utils.private_download_url(publicId, format, {
    resource_type: "raw",
    type: "upload",
  });
}

export default cloudinary;
