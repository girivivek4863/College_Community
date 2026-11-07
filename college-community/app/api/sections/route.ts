import { NextRequest } from "next/server";
import { dbConnect } from "@/lib/db/connect";
import Section from "@/models/Section";
import { err, mongoErr, ok } from "@/lib/api-helpers";

// GET /api/sections – list all sections
// Optionally filter by semesterId: GET /api/sections?semesterId=<id>
export async function GET(request: NextRequest) {
  try {
    await dbConnect();
    const { searchParams } = new URL(request.url);
    const semesterId = searchParams.get("semesterId");

    const filter = semesterId ? { semesterId } : {};
    const sections = await Section.find(filter)
      .populate("semesterId", "number") // embed semester number
      .sort({ name: 1 });

    return ok(sections);
  } catch (error) {
    const { message, status } = mongoErr(error);
    return err(message, status);
  }
}

// POST /api/sections – create a new section
export async function POST(request: NextRequest) {
  try {
    await dbConnect();
    const body = await request.json();
    const section = await Section.create(body);
    return ok(section, 201);
  } catch (error) {
    const { message, status } = mongoErr(error);
    return err(message, status);
  }
}

