import { NextRequest } from "next/server";
import { dbConnect } from "@/lib/db/connect";
import Semester from "@/models/Semester";
import Course from "@/models/Course";
import Section from "@/models/Section";
import { err, invalidId, isValidId, mongoErr, ok } from "@/lib/api-helpers";

type RouteContext = { params: Promise<{ id: string }> };

// GET /api/admin/semesters/[id] - Get semester by ID
export async function GET(_req: NextRequest, { params }: RouteContext) {
  const { id } = await params;
  if (!isValidId(id)) return invalidId();

  try {
    await dbConnect();
    const semester = await Semester.findById(id).populate("courseId", "name");
    if (!semester) return err("Semester not found.", 404);
    return ok(semester);
  } catch (error) {
    const { message, status } = mongoErr(error);
    return err(message, status);
  }
}

// PATCH /api/admin/semesters/[id] - Update semester
export async function PATCH(request: NextRequest, { params }: RouteContext) {
  const { id } = await params;
  if (!isValidId(id)) return invalidId();

  try {
    const body = await request.json().catch(() => null);
    if (!body) return err("Request body is required.", 400);

    const updateData: { number?: number; courseId?: string } = {};

    if (body.number !== undefined) {
      if (typeof body.number !== "number" || body.number < 1) {
        return err("Field 'number' must be a positive integer.", 400);
      }
      updateData.number = body.number;
    }

    if (body.courseId !== undefined) {
      if (!isValidId(body.courseId)) {
        return err("Invalid 'courseId'.", 400);
      }
      await dbConnect();
      const courseExists = await Course.exists({ _id: body.courseId });
      if (!courseExists) {
        return err("Referenced Course does not exist.", 404);
      }
      updateData.courseId = body.courseId;
    }

    if (Object.keys(updateData).length === 0) {
      return err("Provide at least one field ('number' or 'courseId') to update.", 400);
    }

    await dbConnect();
    const semester = await Semester.findByIdAndUpdate(id, updateData, {
      new: true,
      runValidators: true,
    }).populate("courseId", "name");

    if (!semester) return err("Semester not found.", 404);
    return ok(semester);
  } catch (error) {
    const { message, status } = mongoErr(error);
    return err(message, status);
  }
}

// DELETE /api/admin/semesters/[id] - Delete semester
export async function DELETE(_req: NextRequest, { params }: RouteContext) {
  const { id } = await params;
  if (!isValidId(id)) return invalidId();

  try {
    await dbConnect();
    // Guard against cascade orphans
    const childSection = await Section.findOne({ semesterId: id });
    if (childSection) {
      return err("Cannot delete semester because it still has associated sections.", 400);
    }

    const semester = await Semester.findByIdAndDelete(id);
    if (!semester) return err("Semester not found.", 404);
    return ok({ message: "Semester deleted successfully." });
  } catch (error) {
    const { message, status } = mongoErr(error);
    return err(message, status);
  }
}

