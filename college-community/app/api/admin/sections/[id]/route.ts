import { NextRequest } from "next/server";
import { dbConnect } from "@/lib/db/connect";
import Section from "@/models/Section";
import Semester from "@/models/Semester";
import { err, invalidId, isValidId, mongoErr, ok } from "@/lib/api-helpers";

type RouteContext = { params: Promise<{ id: string }> };

// GET /api/admin/sections/[id] - Get section by ID
export async function GET(_req: NextRequest, { params }: RouteContext) {
  const { id } = await params;
  if (!isValidId(id)) return invalidId();

  try {
    await dbConnect();
    const section = await Section.findById(id).populate("semesterId", "number");
    if (!section) return err("Section not found.", 404);
    return ok(section);
  } catch (error) {
    const { message, status } = mongoErr(error);
    return err(message, status);
  }
}

// PATCH /api/admin/sections/[id] - Update section
export async function PATCH(request: NextRequest, { params }: RouteContext) {
  const { id } = await params;
  if (!isValidId(id)) return invalidId();

  try {
    const body = await request.json().catch(() => null);
    if (!body) return err("Request body is required.", 400);

    const updateData: { name?: string; semesterId?: string } = {};

    if (body.name !== undefined) {
      if (typeof body.name !== "string" || !body.name.trim()) {
        return err("Field 'name' must be a non-empty string.", 400);
      }
      updateData.name = body.name.trim();
    }

    if (body.semesterId !== undefined) {
      if (!isValidId(body.semesterId)) {
        return err("Invalid 'semesterId'.", 400);
      }
      await dbConnect();
      const semesterExists = await Semester.exists({ _id: body.semesterId });
      if (!semesterExists) {
        return err("Referenced Semester does not exist.", 404);
      }
      updateData.semesterId = body.semesterId;
    }

    if (Object.keys(updateData).length === 0) {
      return err("Provide at least one field ('name' or 'semesterId') to update.", 400);
    }

    await dbConnect();
    const section = await Section.findByIdAndUpdate(id, updateData, {
      new: true,
      runValidators: true,
    }).populate("semesterId", "number");

    if (!section) return err("Section not found.", 404);
    return ok(section);
  } catch (error) {
    const { message, status } = mongoErr(error);
    return err(message, status);
  }
}

// DELETE /api/admin/sections/[id] - Delete section
export async function DELETE(_req: NextRequest, { params }: RouteContext) {
  const { id } = await params;
  if (!isValidId(id)) return invalidId();

  try {
    await dbConnect();
    const section = await Section.findByIdAndDelete(id);
    if (!section) return err("Section not found.", 404);
    return ok({ message: "Section deleted successfully." });
  } catch (error) {
    const { message, status } = mongoErr(error);
    return err(message, status);
  }
}

