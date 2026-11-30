"use server";

import { auth } from "@clerk/nextjs/server";
import { dbConnect } from "@/lib/db/connect";
import Student from "@/models/Student";
import Department from "@/models/Department";
import Course from "@/models/Course";
import Semester from "@/models/Semester";
import Section from "@/models/Section";
import {
  resolveVerificationStatus,
  type StudentVerificationStatus,
} from "@/lib/student-verification";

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
  isVerified: boolean;
  verificationStatus: StudentVerificationStatus;
  departmentId?: string;
  courseId?: string;
  semesterId?: string;
  sectionId?: string;
  sectionName?: string;
  cohortKey?: string;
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

  if (resolveVerificationStatus(studentDoc) === "blocked") {
    return null;
  }

  // 2. Resolve Department
  let departmentDoc: any = null;
  if (studentDoc.departmentId) {
    departmentDoc = await Department.findById(studentDoc.departmentId).lean();
  }
  if (!departmentDoc && studentDoc.branch) {
    departmentDoc = await Department.findOne({
      name: { $regex: new RegExp(`^${studentDoc.branch.trim()}$`, "i") },
    }).lean();
    if (!departmentDoc) {
      const firstKeyword = studentDoc.branch.trim().split(" ")[0];
      if (firstKeyword && firstKeyword.length > 2) {
        departmentDoc = await Department.findOne({
          name: { $regex: new RegExp(firstKeyword, "i") },
        }).lean();
      }
    }
  }

  // 3. Resolve Course
  let courseDoc: any = null;
  if (studentDoc.courseId) {
    courseDoc = await Course.findById(studentDoc.courseId).lean();
  } else if (departmentDoc && studentDoc.branch) {
    courseDoc = await Course.findOne({
      departmentId: departmentDoc._id,
      name: { $regex: new RegExp(`^${studentDoc.branch.trim()}$`, "i") },
    }).lean();
  }

  // 4. Resolve Semester
  let semesterDoc: any = null;
  if (studentDoc.semesterId) {
    semesterDoc = await Semester.findById(studentDoc.semesterId).lean();
  } else if (courseDoc) {
    const semMatch = studentDoc.yearOrSemester?.match(/\d+/);
    const num = semMatch ? parseInt(semMatch[0], 10) : 1;
    semesterDoc = await Semester.findOne({
      courseId: courseDoc._id,
      number: num,
    }).lean();
  }

  // 5. Resolve Section
  let sectionDoc: any = null;
  if (studentDoc.sectionId) {
    sectionDoc = await Section.findById(studentDoc.sectionId).lean();
  }

  // 6. Build Canonical cohortKey (e.g. "BTech > CSE > Semester 5 > Section E")
  let cohortKey: string | undefined = undefined;
  if (departmentDoc && courseDoc && semesterDoc && sectionDoc) {
    const secName = sectionDoc.name?.startsWith("Section ")
      ? sectionDoc.name
      : `Section ${sectionDoc.name}`;
    cohortKey = `${departmentDoc.name} > ${courseDoc.name} > ${semesterDoc.name} > ${secName}`;
  } else if (departmentDoc && courseDoc && semesterDoc) {
    cohortKey = `${departmentDoc.name} > ${courseDoc.name} > ${semesterDoc.name}`;
  }

  const verificationStatus = resolveVerificationStatus(studentDoc);

  const student: DashboardStudentInfo = {
    id: studentDoc._id.toString(),
    clerkId: studentDoc.clerkId,
    name: studentDoc.name,
    email: studentDoc.email,
    rollNumber: studentDoc.rollNumber || "Not Assigned",
    branch: courseDoc?.name || studentDoc.branch || "General",
    yearOrSemester: semesterDoc?.name || studentDoc.yearOrSemester || "Semester 1",
    avatar: studentDoc.avatar,
    isOnboarded: !!studentDoc.isOnboarded,
    isVerified: verificationStatus === "verified",
    verificationStatus,
    departmentId: studentDoc.departmentId ? studentDoc.departmentId.toString() : departmentDoc?._id?.toString(),
    courseId: studentDoc.courseId ? studentDoc.courseId.toString() : courseDoc?._id?.toString(),
    semesterId: studentDoc.semesterId ? studentDoc.semesterId.toString() : semesterDoc?._id?.toString(),
    sectionId: studentDoc.sectionId ? studentDoc.sectionId.toString() : sectionDoc?._id?.toString(),
    sectionName: sectionDoc?.name,
    cohortKey,
  };

  const department: DashboardDepartmentInfo | null = departmentDoc
    ? {
        id: departmentDoc._id.toString(),
        name: departmentDoc.name,
      }
    : null;

  // 7. Resolve Courses under this Department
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

  // 8. Resolve Current Semester & Sections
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

      // If student has a specific section, place it first in the list
      if (student.sectionId) {
        sections.sort((a, b) => (a.id === student.sectionId ? -1 : b.id === student.sectionId ? 1 : 0));
      }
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

