import { NextRequest } from "next/server";
import { dbConnect } from "@/lib/db/connect";
import Course from "@/models/Course";
import { err, mongoErr, ok } from "@/lib/api-helpers";

// GET /api/courses – list all courses
// Optionally filter by departmentId: GET /api/courses?departmentId=<id>
export async function GET(request: NextRequest) {
  try {
    await dbConnect();
    const { searchParams } = new URL(request.url);
    const departmentId = searchParams.get("departmentId");

    const filter = departmentId ? { departmentId } : {};
    const courses = await Course.find(filter)
      .populate("departmentId", "name") // embed department name
      .sort({ name: 1 });

    return ok(courses);
  } catch (error) {
    const { message, status } = mongoErr(error);
    return err(message, status);
  }
}

// POST /api/courses – create a new course
export async function POST(request: NextRequest) {
  try {
    await dbConnect();
    const body = await request.json();
    const course = await Course.create(body);
    return ok(course, 201);
  } catch (error) {
    const { message, status } = mongoErr(error);
    return err(message, status);
  }
}

