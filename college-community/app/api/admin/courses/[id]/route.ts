import { NextRequest } from "next/server";
import { dbConnect } from "@/lib/db/connect";
import Course from "@/models/Course";
import Department from "@/models/Department";
import Semester from "@/models/Semester";
import { err, invalidId, isValidId, mongoErr, ok } from "@/lib/api-helpers";

type RouteContext = { params: Promise<{ id: string }> };

// GET /api/admin/courses/[id] - Get course by ID
export async function GET(_req: NextRequest, { params }: RouteContext) {
  const { id } = await params;
  if (!isValidId(id)) return invalidId();

  try {
    await dbConnect();
    const course = await Course.findById(id).populate("departmentId", "name");
    if (!course) return err("Course not found.", 404);
    return ok(course);
  } catch (error) {
    const { message, status } = mongoErr(error);
    return err(message, status);
  }
}

// PATCH /api/admin/courses/[id] - Update course
export async function PATCH(request: NextRequest, { params }: RouteContext) {
  const { id } = await params;
  if (!isValidId(id)) return invalidId();

  try {
    const body = await request.json().catch(() => null);
    if (!body) return err("Request body is required.", 400);

    const updateData: { name?: string; departmentId?: string } = {};

    if (body.name !== undefined) {
      if (typeof body.name !== "string" || !body.name.trim()) {
        return err("Field 'name' must be a non-empty string.", 400);
      }
      updateData.name = body.name.trim();
    }

    if (body.departmentId !== undefined) {
      if (!isValidId(body.departmentId)) {
        return err("Invalid 'departmentId'.", 400);
      }
      await dbConnect();
      const departmentExists = await Department.exists({ _id: body.departmentId });
      if (!departmentExists) {
        return err("Referenced Department does not exist.", 404);
      }
      updateData.departmentId = body.departmentId;
    }

    if (Object.keys(updateData).length === 0) {
      return err("Provide at least one field ('name' or 'departmentId') to update.", 400);
    }

    await dbConnect();
    const course = await Course.findByIdAndUpdate(id, updateData, {
      new: true,
      runValidators: true,
    }).populate("departmentId", "name");

    if (!course) return err("Course not found.", 404);
    return ok(course);
  } catch (error) {
    const { message, status } = mongoErr(error);
    return err(message, status);
  }
}

// DELETE /api/admin/courses/[id] - Delete course
export async function DELETE(_req: NextRequest, { params }: RouteContext) {
  const { id } = await params;
  if (!isValidId(id)) return invalidId();

  try {
    await dbConnect();
    // Guard against cascade orphans
    const childSemester = await Semester.findOne({ courseId: id });
    if (childSemester) {
      return err("Cannot delete course because it still has associated semesters.", 400);
    }

    const course = await Course.findByIdAndDelete(id);
    if (!course) return err("Course not found.", 404);
    return ok({ message: "Course deleted successfully." });
  } catch (error) {
    const { message, status } = mongoErr(error);
    return err(message, status);
  }
}

