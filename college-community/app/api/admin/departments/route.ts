import { NextRequest } from "next/server";
import { dbConnect } from "@/lib/db/connect";
import Department from "@/models/Department";
import { err, mongoErr, ok } from "@/lib/api-helpers";

// GET /api/admin/departments - List all departments
export async function GET() {
  try {
    await dbConnect();
    const departments = await Department.find().sort({ name: 1 });
    return ok(departments);
  } catch (error) {
    const { message, status } = mongoErr(error);
    return err(message, status);
  }
}

// POST /api/admin/departments - Create department
export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => null);
    if (!body || !body.name || typeof body.name !== "string" || !body.name.trim()) {
      return err("Field 'name' is required and must be a non-empty string.", 400);
    }

    await dbConnect();
    const department = await Department.create({ name: body.name.trim() });
    return ok(department, 201);
  } catch (error) {
    const { message, status } = mongoErr(error);
    return err(message, status);
  }
}

