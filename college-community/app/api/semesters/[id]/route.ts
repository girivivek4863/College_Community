import { NextRequest } from "next/server";
import { dbConnect } from "@/lib/db/connect";
import Semester from "@/models/Semester";
import { err, invalidId, isValidId, mongoErr, ok } from "@/lib/api-helpers";

type RouteContext = { params: Promise<{ id: string }> };

// GET /api/semesters/[id] – fetch a single semester (with course populated)
export async function GET(_req: NextRequest, { params }: RouteContext) {
  const { id } = await params;
  if (!isValidId(id)) return invalidId();

  try {
    await dbConnect();
    const semester = await Semester.findById(id).populate("courseId", "name");
    if (!semester) return err("Semester not found", 404);
    return ok(semester);
  } catch (error) {
    const { message, status } = mongoErr(error);
    return err(message, status);
  }
}

// PATCH /api/semesters/[id] – update number or courseId
export async function PATCH(request: NextRequest, { params }: RouteContext) {
  const { id } = await params;
  if (!isValidId(id)) return invalidId();

  try {
    await dbConnect();
    const body = await request.json();
    const semester = await Semester.findByIdAndUpdate(id, body, {
      new: true,
      runValidators: true,
    }).populate("courseId", "name");
    if (!semester) return err("Semester not found", 404);
    return ok(semester);
  } catch (error) {
    const { message, status } = mongoErr(error);
    return err(message, status);
  }
}

// DELETE /api/semesters/[id] – remove a semester
export async function DELETE(_req: NextRequest, { params }: RouteContext) {
  const { id } = await params;
  if (!isValidId(id)) return invalidId();

  try {
    await dbConnect();
    const semester = await Semester.findByIdAndDelete(id);
    if (!semester) return err("Semester not found", 404);
    return ok({ message: "Semester deleted successfully" });
  } catch (error) {
    const { message, status } = mongoErr(error);
    return err(message, status);
  }
}

