import { NextRequest } from "next/server";
import { dbConnect } from "@/lib/db/connect";
import Section from "@/models/Section";
import Semester from "@/models/Semester";
import { err, isValidId, mongoErr, ok } from "@/lib/api-helpers";

// GET /api/admin/sections - List sections (optionally filtered by ?semesterId=)
export async function GET(request: NextRequest) {
  try {
    await dbConnect();
    const { searchParams } = new URL(request.url);
    const semesterId = searchParams.get("semesterId");

    const filter = semesterId && isValidId(semesterId) ? { semesterId } : {};
    const sections = await Section.find(filter)
      .populate("semesterId", "number")
      .sort({ name: 1 });

    return ok(sections);
  } catch (error) {
    const { message, status } = mongoErr(error);
    return err(message, status);
  }
}

// POST /api/admin/sections - Create section
export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => null);
    if (!body?.name || typeof body.name !== "string" || !body.name.trim()) {
      return err("Field 'name' is required and must be a non-empty string.", 400);
    }
    if (!body?.semesterId || !isValidId(body.semesterId)) {
      return err("Valid 'semesterId' is required.", 400);
    }

    await dbConnect();
    const semesterExists = await Semester.exists({ _id: body.semesterId });
    if (!semesterExists) {
      return err("Referenced Semester does not exist.", 404);
    }

    const section = await Section.create({
      name: body.name.trim(),
      semesterId: body.semesterId,
    });
    return ok(section, 201);
  } catch (error) {
    const { message, status } = mongoErr(error);
    return err(message, status);
  }
}

