import { NextRequest } from "next/server";
import { dbConnect } from "@/lib/db/connect";
import Course from "@/models/Course";
import Department from "@/models/Department";
import { err, isValidId, mongoErr, ok } from "@/lib/api-helpers";

// GET /api/admin/courses - List courses (optionally filtered by ?departmentId=)
export async function GET(request: NextRequest) {
  try {
    await dbConnect();
    const { searchParams } = new URL(request.url);
    const departmentId = searchParams.get("departmentId");

    const filter = departmentId && isValidId(departmentId) ? { departmentId } : {};
    const courses = await Course.find(filter)
      .populate("departmentId", "name")
      .sort({ name: 1 });

    return ok(courses);
  } catch (error) {
    const { message, status } = mongoErr(error);
    return err(message, status);
  }
}

// POST /api/admin/courses - Create course
export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => null);
    if (!body?.name || typeof body.name !== "string" || !body.name.trim()) {
      return err("Field 'name' is required and must be a non-empty string.", 400);
    }
    if (!body?.departmentId || !isValidId(body.departmentId)) {
      return err("Valid 'departmentId' is required.", 400);
    }

    await dbConnect();
    const departmentExists = await Department.exists({ _id: body.departmentId });
    if (!departmentExists) {
      return err("Referenced Department does not exist.", 404);
    }

    const course = await Course.create({
      name: body.name.trim(),
      departmentId: body.departmentId,
    });
    return ok(course, 201);
  } catch (error) {
    const { message, status } = mongoErr(error);
    return err(message, status);
  }
}

