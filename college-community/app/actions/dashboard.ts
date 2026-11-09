"use server";

import { auth } from "@clerk/nextjs/server";
import { dbConnect } from "@/lib/db/connect";
import Student from "@/models/Student";
import Department from "@/models/Department";
import Course from "@/models/Course";
import Semester from "@/models/Semester";
import Section from "@/models/Section";

export interface DashboardStudentInfo {
  id: string;
  clerkId: string;
  name: string;
  email: string;
  rollNumber: string;
  branch: string;
  yearOrSemester: string;
  avatar?: string;
  isOnboarded: boolean;
}

export interface DashboardDepartmentInfo {
  id: string;
  name: string;
}

export interface DashboardCourseInfo {
  id: string;
  name: string;
}

export interface DashboardSectionInfo {
  id: string;
  name: string;
  courseName?: string;
}

export interface DashboardClassmateInfo {
  id: string;
  name: string;
  rollNumber?: string;
  avatar?: string;
}

export interface AggregatedDashboardData {
  student: DashboardStudentInfo;
  department: DashboardDepartmentInfo | null;
  courses: DashboardCourseInfo[];
  currentSemesterNumber: number;
  sections: DashboardSectionInfo[];
  classmates: {
    totalCount: number;
    recent: DashboardClassmateInfo[];
  };
}

/**
 * Server Action: Fetches and aggregates all academic data for the logged-in student.
 * Links Student -> Department -> Courses -> Semester -> Sections + Peer community.
 */
export async function getStudentDashboardData(): Promise<AggregatedDashboardData | null> {
  const { userId } = await auth();

  if (!userId) {
    return null;
  }

  await dbConnect();

  // 1. Fetch authenticated student document
  const studentDoc = await Student.findOne({ clerkId: userId }).lean();

  if (!studentDoc || !studentDoc.isOnboarded) {
    return null;
  }

  const student: DashboardStudentInfo = {
    id: studentDoc._id.toString(),
    clerkId: studentDoc.clerkId,
    name: studentDoc.name,
    email: studentDoc.email,
    rollNumber: studentDoc.rollNumber || "Not Assigned",
    branch: studentDoc.branch || "General",
    yearOrSemester: studentDoc.yearOrSemester || "Semester 1",
    avatar: studentDoc.avatar,
    isOnboarded: !!studentDoc.isOnboarded,
  };

  // 2. Resolve Department
  let departmentDoc: any = null;

  if (studentDoc.departmentId) {
    departmentDoc = await Department.findById(studentDoc.departmentId).lean();
  }

  if (!departmentDoc && studentDoc.branch) {
    // Exact or case-insensitive match on branch name
    departmentDoc = await Department.findOne({
      name: { $regex: new RegExp(`^${studentDoc.branch.trim()}$`, "i") },
    }).lean();

    // Partial keyword fallback (e.g., "Computer Science" in "Computer Science & Engineering")
    if (!departmentDoc) {
      const firstKeyword = studentDoc.branch.trim().split(" ")[0];
      if (firstKeyword && firstKeyword.length > 2) {
        departmentDoc = await Department.findOne({
          name: { $regex: new RegExp(firstKeyword, "i") },
        }).lean();
      }
    }
  }

  const department: DashboardDepartmentInfo | null = departmentDoc
    ? {
        id: departmentDoc._id.toString(),
        name: departmentDoc.name,
      }
    : null;

  // 3. Resolve Courses under this Department
  let courses: DashboardCourseInfo[] = [];
  const courseIdMap = new Map<string, string>();

  if (departmentDoc) {
    const courseDocs = await Course.find({ departmentId: departmentDoc._id })
      .sort({ name: 1 })
      .lean();

    courses = courseDocs.map((c: any) => {
      const cId = c._id.toString();
      courseIdMap.set(cId, c.name);
      return {
        id: cId,
        name: c.name,
      };
    });
  }

  // 4. Resolve Current Semester & Sections
  // Parse numeric semester from yearOrSemester (e.g. "Semester 3 (2nd Year)" -> 3)
  const semMatch = student.yearOrSemester.match(/\d+/);
  const currentSemesterNumber = semMatch ? parseInt(semMatch[0], 10) : 1;

  let sections: DashboardSectionInfo[] = [];

  if (courses.length > 0) {
    const courseObjIds = courses.map((c) => c.id);

    // Find Semesters matching this semester number across the department's courses
    const semesterDocs = await Semester.find({
      courseId: { $in: courseObjIds },
      number: currentSemesterNumber,
    }).lean();

    if (semesterDocs.length > 0) {
      const semesterObjIds = semesterDocs.map((s: any) => s._id);

      const sectionDocs = await Section.find({
        semesterId: { $in: semesterObjIds },
      })
        .populate("semesterId")
        .sort({ name: 1 })
        .lean();

      sections = sectionDocs.map((sec: any) => {
        const parentCourseId = sec.semesterId?.courseId?.toString();
        const courseName = parentCourseId ? courseIdMap.get(parentCourseId) : undefined;

        return {
          id: sec._id.toString(),
          name: sec.name,
          courseName,
        };
      });
    }
  }

  // 5. Query Classmates / Peer Community in the same branch & semester
  const peerQuery: any = {
    branch: studentDoc.branch,
    isOnboarded: true,
  };

  if (studentDoc.yearOrSemester) {
    peerQuery.yearOrSemester = studentDoc.yearOrSemester;
  }

  const totalClassmates = await Student.countDocuments(peerQuery);

  const peerDocs = await Student.find({
    ...peerQuery,
    clerkId: { $ne: userId },
  })
    .sort({ createdAt: -1 })
    .limit(6)
    .select("_id name rollNumber avatar")
    .lean();

  const recentClassmates: DashboardClassmateInfo[] = peerDocs.map((p: any) => ({
    id: p._id.toString(),
    name: p.name,
    rollNumber: p.rollNumber,
    avatar: p.avatar,
  }));

  return {
    student,
    department,
    courses,
    currentSemesterNumber,
    sections,
    classmates: {
      totalCount: totalClassmates,
      recent: recentClassmates,
    },
  };
}

