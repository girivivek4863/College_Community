import { NextRequest } from "next/server";
import { dbConnect } from "@/lib/db/connect";
import Department from "@/models/Department";
import { err, invalidId, isValidId, mongoErr, ok } from "@/lib/api-helpers";

// Next.js 15+ dynamic params are async
type RouteContext = { params: Promise<{ id: string }> };

// GET /api/departments/[id] – fetch a single department
export async function GET(_req: NextRequest, { params }: RouteContext) {
  const { id } = await params;
  if (!isValidId(id)) return invalidId();

  try {
    await dbConnect();
    const department = await Department.findById(id);
    if (!department) return err("Department not found", 404);
    return ok(department);
  } catch (error) {
    const { message, status } = mongoErr(error);
    return err(message, status);
  }
}

// PATCH /api/departments/[id] – update name
export async function PATCH(request: NextRequest, { params }: RouteContext) {
  const { id } = await params;
  if (!isValidId(id)) return invalidId();

  try {
    await dbConnect();
    const body = await request.json();
    const department = await Department.findByIdAndUpdate(id, body, {
      new: true,          // return the updated document
      runValidators: true, // enforce schema validation on update
    });
    if (!department) return err("Department not found", 404);
    return ok(department);
  } catch (error) {
    const { message, status } = mongoErr(error);
    return err(message, status);
  }
}

// DELETE /api/departments/[id] – remove a department
export async function DELETE(_req: NextRequest, { params }: RouteContext) {
  const { id } = await params;
  if (!isValidId(id)) return invalidId();

  try {
    await dbConnect();
    const department = await Department.findByIdAndDelete(id);
    if (!department) return err("Department not found", 404);
    return ok({ message: "Department deleted successfully" });
  } catch (error) {
    const { message, status } = mongoErr(error);
    return err(message, status);
  }
}

