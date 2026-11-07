import { NextRequest } from "next/server";
import { dbConnect } from "@/lib/db/connect";
import Department from "@/models/Department";
import { err, mongoErr, ok } from "@/lib/api-helpers";

// GET /api/departments – list all departments (sorted A→Z)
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

// POST /api/departments – create a new department
export async function POST(request: NextRequest) {
  try {
    await dbConnect();
    const body = await request.json();
    const department = await Department.create(body);
    return ok(department, 201);
  } catch (error) {
    const { message, status } = mongoErr(error);
    return err(message, status);
  }
}

