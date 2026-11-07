import { NextRequest } from "next/server";
import { dbConnect } from "@/lib/db/connect";
import Department from "@/models/Department";
import Course from "@/models/Course";
import { err, invalidId, isValidId, mongoErr, ok } from "@/lib/api-helpers";

type RouteContext = { params: Promise<{ id: string }> };

// GET /api/admin/departments/[id] - Get department by ID
export async function GET(_req: NextRequest, { params }: RouteContext) {
  const { id } = await params;
  if (!isValidId(id)) return invalidId();

  try {
    await dbConnect();
    const department = await Department.findById(id);
    if (!department) return err("Department not found.", 404);
    return ok(department);
  } catch (error) {
    const { message, status } = mongoErr(error);
    return err(message, status);
  }
}

// PATCH /api/admin/departments/[id] - Update department
export async function PATCH(request: NextRequest, { params }: RouteContext) {
  const { id } = await params;
  if (!isValidId(id)) return invalidId();

  try {
    const body = await request.json().catch(() => null);
    if (!body || !body.name || typeof body.name !== "string" || !body.name.trim()) {
      return err("Field 'name' is required and must be a non-empty string.", 400);
    }

    await dbConnect();
    const department = await Department.findByIdAndUpdate(
      id,
      { name: body.name.trim() },
      { new: true, runValidators: true }
    );
    if (!department) return err("Department not found.", 404);
    return ok(department);
  } catch (error) {
    const { message, status } = mongoErr(error);
    return err(message, status);
  }
}

// DELETE /api/admin/departments/[id] - Delete department
export async function DELETE(_req: NextRequest, { params }: RouteContext) {
  const { id } = await params;
  if (!isValidId(id)) return invalidId();

  try {
    await dbConnect();
    // Check if child courses exist before deleting
    const childCourse = await Course.findOne({ departmentId: id });
    if (childCourse) {
      return err("Cannot delete department because it still has associated courses.", 400);
    }

    const department = await Department.findByIdAndDelete(id);
    if (!department) return err("Department not found.", 404);
    return ok({ message: "Department deleted successfully." });
  } catch (error) {
    const { message, status } = mongoErr(error);
    return err(message, status);
  }
}

