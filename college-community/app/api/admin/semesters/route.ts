import { NextRequest } from "next/server";
import { dbConnect } from "@/lib/db/connect";
import Semester from "@/models/Semester";
import Course from "@/models/Course";
import { err, isValidId, mongoErr, ok } from "@/lib/api-helpers";

// GET /api/admin/semesters - List semesters (optionally filtered by ?courseId=)
export async function GET(request: NextRequest) {
  try {
    await dbConnect();
    const { searchParams } = new URL(request.url);
    const courseId = searchParams.get("courseId");

    const filter = courseId && isValidId(courseId) ? { courseId } : {};
    const semesters = await Semester.find(filter)
      .populate("courseId", "name")
      .sort({ number: 1 });

    return ok(semesters);
  } catch (error) {
    const { message, status } = mongoErr(error);
    return err(message, status);
  }
}

// POST /api/admin/semesters - Create semester
export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => null);
    if (body?.number === undefined || typeof body.number !== "number" || body.number < 1) {
      return err("Field 'number' is required and must be a positive integer.", 400);
    }
    if (!body?.courseId || !isValidId(body.courseId)) {
      return err("Valid 'courseId' is required.", 400);
    }

    await dbConnect();
    const courseExists = await Course.exists({ _id: body.courseId });
    if (!courseExists) {
      return err("Referenced Course does not exist.", 404);
    }

    const semester = await Semester.create({
      number: body.number,
      courseId: body.courseId,
    });
    return ok(semester, 201);
  } catch (error) {
    const { message, status } = mongoErr(error);
    return err(message, status);
  }
}

