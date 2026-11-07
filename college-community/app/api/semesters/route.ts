import { NextRequest } from "next/server";
import { dbConnect } from "@/lib/db/connect";
import Semester from "@/models/Semester";
import { err, mongoErr, ok } from "@/lib/api-helpers";

// GET /api/semesters – list all semesters
// Optionally filter by courseId: GET /api/semesters?courseId=<id>
export async function GET(request: NextRequest) {
  try {
    await dbConnect();
    const { searchParams } = new URL(request.url);
    const courseId = searchParams.get("courseId");

    const filter = courseId ? { courseId } : {};
    const semesters = await Semester.find(filter)
      .populate("courseId", "name") // embed course name
      .sort({ number: 1 });

    return ok(semesters);
  } catch (error) {
    const { message, status } = mongoErr(error);
    return err(message, status);
  }
}

// POST /api/semesters – create a new semester
export async function POST(request: NextRequest) {
  try {
    await dbConnect();
    const body = await request.json();
    const semester = await Semester.create(body);
    return ok(semester, 201);
  } catch (error) {
    const { message, status } = mongoErr(error);
    return err(message, status);
  }
}

