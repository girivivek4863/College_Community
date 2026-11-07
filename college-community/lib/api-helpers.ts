/**
 * Shared utilities for Next.js App Router route handlers.
 *
 * Provides typed JSON response helpers, ObjectId validation,
 * and a unified Mongoose error → HTTP status mapper so every
 * route returns a consistent { success, data | message } shape.
 */

import { NextResponse } from "next/server";
import mongoose from "mongoose";

// ─── Response shape types ─────────────────────────────────────────────────────

export type ApiSuccess<T> = { success: true; data: T };
export type ApiError = { success: false; message: string };

// ─── Response helpers ─────────────────────────────────────────────────────────

/** 2xx success – wraps data in { success: true, data } */
export function ok<T>(data: T, status = 200) {
  return NextResponse.json<ApiSuccess<T>>({ success: true, data }, { status });
}

/** 4xx / 5xx error – wraps message in { success: false, message } */
export function err(message: string, status = 500) {
  return NextResponse.json<ApiError>({ success: false, message }, { status });
}

// ─── ObjectId validation ──────────────────────────────────────────────────────

/** Returns true only for a syntactically valid 24-char hex ObjectId. */
export function isValidId(id: string): boolean {
  return mongoose.Types.ObjectId.isValid(id);
}

/** Returns a 400 error response when the id is malformed. */
export function invalidId() {
  return err("Invalid or malformed ID", 400);
}

// ─── Mongoose error mapper ────────────────────────────────────────────────────

/**
 * Converts common Mongoose errors into { message, status } pairs so route
 * handlers don't need to repeat the same branching logic.
 *
 * | Error type              | HTTP status |
 * |-------------------------|-------------|
 * | ValidationError         | 400         |
 * | Duplicate key (code 11000) | 409      |
 * | Everything else         | 500         |
 */
export function mongoErr(error: unknown): { message: string; status: number } {
  if (error instanceof mongoose.Error.ValidationError) {
    const message = Object.values(error.errors)
      .map((e) => e.message)
      .join(", ");
    return { message, status: 400 };
  }

  const code = (error as { code?: number })?.code;
  if (code === 11000) {
    return { message: "A record with that value already exists", status: 409 };
  }

  return {
    message: error instanceof Error ? error.message : "Internal server error",
    status: 500,
  };
}

