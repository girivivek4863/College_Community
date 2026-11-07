import { NextRequest } from "next/server";
import { dbConnect } from "@/lib/db/connect";
import Course from "@/models/Course";
import { err, invalidId, isValidId, mongoErr, ok } from "@/lib/api-helpers";

type RouteContext = { params: Promise<{ id: string }> };

// GET /api/courses/[id] – fetch a single course (with department populated)
export async function GET(_req: NextRequest, { params }: RouteContext) {
  const { id } = await params;
  if (!isValidId(id)) return invalidId();

  try {
    await dbConnect();
    const course = await Course.findById(id).populate("departmentId", "name");
    if (!course) return err("Course not found", 404);
    return ok(course);
  } catch (error) {
    const { message, status } = mongoErr(error);
    return err(message, status);
  }
}

// PATCH /api/courses/[id] – update name or departmentId
export async function PATCH(request: NextRequest, { params }: RouteContext) {
  const { id } = await params;
  if (!isValidId(id)) return invalidId();

  try {
    await dbConnect();
    const body = await request.json();
    const course = await Course.findByIdAndUpdate(id, body, {
      new: true,
      runValidators: true,
    }).populate("departmentId", "name");
    if (!course) return err("Course not found", 404);
    return ok(course);
  } catch (error) {
    const { message, status } = mongoErr(error);
    return err(message, status);
  }
}

// DELETE /api/courses/[id] – remove a course
export async function DELETE(_req: NextRequest, { params }: RouteContext) {
  const { id } = await params;
  if (!isValidId(id)) return invalidId();

  try {
    await dbConnect();
    const course = await Course.findByIdAndDelete(id);
    if (!course) return err("Course not found", 404);
    return ok({ message: "Course deleted successfully" });
  } catch (error) {
    const { message, status } = mongoErr(error);
    return err(message, status);
  }
}

