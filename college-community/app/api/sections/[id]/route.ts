import { NextRequest } from "next/server";
import { dbConnect } from "@/lib/db/connect";
import Section from "@/models/Section";
import { err, invalidId, isValidId, mongoErr, ok } from "@/lib/api-helpers";

type RouteContext = { params: Promise<{ id: string }> };

// GET /api/sections/[id] – fetch a single section (with semester populated)
export async function GET(_req: NextRequest, { params }: RouteContext) {
  const { id } = await params;
  if (!isValidId(id)) return invalidId();

  try {
    await dbConnect();
    const section = await Section.findById(id).populate("semesterId", "number");
    if (!section) return err("Section not found", 404);
    return ok(section);
  } catch (error) {
    const { message, status } = mongoErr(error);
    return err(message, status);
  }
}

// PATCH /api/sections/[id] – update name or semesterId
export async function PATCH(request: NextRequest, { params }: RouteContext) {
  const { id } = await params;
  if (!isValidId(id)) return invalidId();

  try {
    await dbConnect();
    const body = await request.json();
    const section = await Section.findByIdAndUpdate(id, body, {
      new: true,
      runValidators: true,
    }).populate("semesterId", "number");
    if (!section) return err("Section not found", 404);
    return ok(section);
  } catch (error) {
    const { message, status } = mongoErr(error);
    return err(message, status);
  }
}

// DELETE /api/sections/[id] – remove a section
export async function DELETE(_req: NextRequest, { params }: RouteContext) {
  const { id } = await params;
  if (!isValidId(id)) return invalidId();

  try {
    await dbConnect();
    const section = await Section.findByIdAndDelete(id);
    if (!section) return err("Section not found", 404);
    return ok({ message: "Section deleted successfully" });
  } catch (error) {
    const { message, status } = mongoErr(error);
    return err(message, status);
  }
}

