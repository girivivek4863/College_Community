import { NextRequest, NextResponse } from "next/server";
import { dbConnect } from "@/lib/db/connect";
import Resource from "@/models/Resource";
import { getPrivateDownloadUrl } from "@/lib/cloudinary";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    await dbConnect();

    const resource = await Resource.findById(id).lean();
    if (!resource || !resource.fileUrl) {
      return new NextResponse("Resource not found", { status: 404 });
    }

    const fileUrl = resource.fileUrl;
    const downloadParam = request.nextUrl.searchParams.get("download") === "true";

    // If it's a Cloudinary raw resource (PDF or office document)
    if (fileUrl.includes("res.cloudinary.com") && fileUrl.includes("/raw/upload/")) {
      const match = fileUrl.match(/\/upload\/(?:v\d+\/)?(.+)$/);
      if (match && match[1]) {
        const publicId = decodeURIComponent(match[1]);
        const signedDownloadUrl = getPrivateDownloadUrl(publicId, "pdf");

        const cldRes = await fetch(signedDownloadUrl);
        if (cldRes.ok) {
          const contentType = cldRes.headers.get("content-type") || "application/pdf";
          const filename = resource.title
            ? `${resource.title.replace(/[^a-zA-Z0-9_-]/g, "_")}.pdf`
            : "document.pdf";

          const disposition = downloadParam
            ? `attachment; filename="${filename}"`
            : `inline; filename="${filename}"`;

          return new NextResponse(cldRes.body, {
            status: 200,
            headers: {
              "Content-Type": contentType,
              "Content-Disposition": disposition,
              "Cache-Control": "public, max-age=3600, s-maxage=3600",
            },
          });
        } else {
          console.warn("[Resource View] Cloudinary signed fetch failed with status:", cldRes.status);
        }
      }
    }

    // Direct redirection fallback for non-Cloudinary or already public URLs
    return NextResponse.redirect(fileUrl, { status: 302 });
  } catch (error: any) {
    console.error("[Resource View API] Error:", error);
    return new NextResponse("Failed to load document", { status: 500 });
  }
}
