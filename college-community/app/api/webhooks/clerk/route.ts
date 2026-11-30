import { NextRequest } from "next/server";
import { Webhook } from "svix";
import { WebhookEvent } from "@clerk/nextjs/server";
import { dbConnect } from "@/lib/db/connect";
import Student from "@/models/Student";

export async function POST(req: NextRequest) {
  const WEBHOOK_SECRET = process.env.CLERK_WEBHOOK_SECRET || process.env.SIGNING_SECRET;

  if (!WEBHOOK_SECRET) {
    console.error("[Clerk Webhook] Missing CLERK_WEBHOOK_SECRET environment variable.");
    return new Response("Webhook secret not configured on server", { status: 500 });
  }

  // 1. Extract Svix headers from incoming request
  const svix_id = req.headers.get("svix-id");
  const svix_timestamp = req.headers.get("svix-timestamp");
  const svix_signature = req.headers.get("svix-signature");

  if (!svix_id || !svix_timestamp || !svix_signature) {
    return new Response("Error: Missing required Svix headers", { status: 400 });
  }

  // 2. Read raw request payload
  const payload = await req.text();
  const wh = new Webhook(WEBHOOK_SECRET);

  // 3. Declare evt scoped outside try-catch
  let evt: WebhookEvent;

  // 4. Verify webhook signature with strict early return on failure
  // try {
  //   evt = wh.verify(payload, {
  //     "svix-id": svix_id,
  //     "svix-timestamp": svix_timestamp,
  //     "svix-signature": svix_signature,
  //   }) as unknown as WebhookEvent;
  // } catch (err) {
  //   console.error("[Clerk Webhook] Error verifying webhook:", err);
  //   return new Response("Error verifying webhook", { status: 400 });
  // }


  
  // 4. Verify webhook signature and manually parse payload
  try {
    // Ye sirf verify karega. Agar galat hua toh error throw kar dega.
    wh.verify(payload, {
      "svix-id": svix_id,
      "svix-timestamp": svix_timestamp,
      "svix-signature": svix_signature,
    });
    
    // Verify hone ke baad hum payload ko khud object me convert kar lenge
    evt = JSON.parse(payload);
    
  } catch (err) {
    console.error("[Clerk Webhook] Error verifying webhook:", err);
    return new Response("Error verifying webhook", { status: 400 });
  }



  // Guard against undefined evt before accessing .type
  if (!evt) {
    return new Response("Error: Webhook event could not be parsed", { status: 400 });
  }

  const eventType = evt.type;

  try {
    await dbConnect();

    // 5. Handle user.created event
    if (eventType === "user.created") {
      const { id, email_addresses, primary_email_address_id, first_name, last_name, image_url } = evt.data;

      const primaryEmail =
        email_addresses?.find((e) => e.id === primary_email_address_id)?.email_address ||
        email_addresses?.[0]?.email_address;

      if (!primaryEmail) {
        return new Response("User event missing email address", { status: 400 });
      }

      const fullName = `${first_name ?? ""} ${last_name ?? ""}`.trim() || primaryEmail.split("@")[0];

      // Upsert student record
      await Student.findOneAndUpdate(
        { clerkId: id },
        {
          clerkId: id,
          email: primaryEmail,
          name: fullName,
          firstName: first_name ?? "",
          lastName: last_name ?? "",
          avatar: image_url ?? "",
        },
        { upsert: true, new: true, setDefaultsOnInsert: true }
      );

      return new Response("Student record created successfully", { status: 201 });
    }

    // 6. Handle user.updated event
    if (eventType === "user.updated") {
      const { id, email_addresses, primary_email_address_id, first_name, last_name, image_url } = evt.data;

      const primaryEmail =
        email_addresses?.find((e) => e.id === primary_email_address_id)?.email_address ||
        email_addresses?.[0]?.email_address;

      const fullName = `${first_name ?? ""} ${last_name ?? ""}`.trim() || primaryEmail?.split("@")[0];

      const existingStudent = await Student.findOne({ clerkId: id }).select("avatar").lean();
      const hasCustomAvatar = Boolean(
        existingStudent?.avatar && existingStudent.avatar.includes("res.cloudinary.com")
      );

      await Student.findOneAndUpdate(
        { clerkId: id },
        {
          ...(primaryEmail && { email: primaryEmail }),
          ...(fullName && { name: fullName }),
          firstName: first_name ?? "",
          lastName: last_name ?? "",
          ...(!hasCustomAvatar && { avatar: image_url ?? "" }),
        }
      );

      return new Response("Student record updated successfully", { status: 200 });
    }

    // 7. Handle user.deleted event
    if (eventType === "user.deleted") {
      const { id } = evt.data;
      if (id) {
        await Student.findOneAndDelete({ clerkId: id });
      }
      return new Response("Student record deleted successfully", { status: 200 });
    }

    return new Response(`Event ${eventType} received and ignored`, { status: 200 });
  } catch (dbError) {
    console.error(`[Clerk Webhook] Database error processing ${eventType}:`, dbError);
    return new Response("Internal server error processing webhook", { status: 500 });
  }
}
